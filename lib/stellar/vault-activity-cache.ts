import type { VaultActivityEntry } from './vault-activity'
import type { StellarNetwork } from './network-config'

export type VaultActivityPageData = {
  entries: VaultActivityEntry[]
  nextCursor: string | null
  hasMore: boolean
}

type CacheEntry = {
  data: VaultActivityPageData
  timestamp: number
  ttlMs: number
}

const store = new Map<string, CacheEntry>()
const index = new Map<string, Set<string>>()
const inflight = new Map<string, InflightEntry>()
const generations = new Map<string, number>()
const DEFAULT_TTL = 25_000
const MAX_PAGES = 500

type InflightEntry = {
  promise: Promise<VaultActivityPageData>
  generation: number
}

function buildCacheKey(
  network: StellarNetwork,
  account: string,
  vault: string,
  cursor: string | null,
  limit: number,
): string {
  return `${network}:${account}:${vault}:${cursor ?? 'first'}:${limit}`
}

function buildIndexKey(network: StellarNetwork, account: string, vault: string): string {
  return `${network}:${account}:${vault}`
}

function removeStoreKey(idxKey: string, key: string): void {
  store.delete(key)
  const keys = index.get(idxKey)
  if (!keys) return
  keys.delete(key)
  if (keys.size === 0) index.delete(idxKey)
}

function purgeExpiredEntries(now = Date.now()): void {
  for (const [key, entry] of store) {
    if (now - entry.timestamp <= entry.ttlMs) continue
    store.delete(key)
  }

  for (const [idxKey, keys] of index) {
    for (const key of keys) {
      if (!store.has(key)) keys.delete(key)
    }
    if (keys.size === 0) index.delete(idxKey)
  }
}

function enforcePageLimit(): void {
  while (store.size > MAX_PAGES) {
    const oldest = store.keys().next().value as string | undefined
    if (!oldest) return

    store.delete(oldest)
    for (const [idxKey, keys] of index) {
      if (!keys.delete(oldest)) continue
      if (keys.size === 0) index.delete(idxKey)
      break
    }
  }
}

export function getCachedVaultActivityPage(
  account: string,
  vault: string,
  cursor: string | null,
  limit: number,
  network: StellarNetwork = 'testnet',
): VaultActivityPageData | null {
  purgeExpiredEntries()
  const key = buildCacheKey(network, account, vault, cursor, limit)
  const entry = store.get(key)
  if (!entry) return null
  store.delete(key)
  store.set(key, entry)
  return entry.data
}

export function setCachedVaultActivityPage(
  account: string,
  vault: string,
  cursor: string | null,
  limit: number,
  data: VaultActivityPageData,
  ttlMs: number = DEFAULT_TTL,
  network: StellarNetwork = 'testnet',
): void {
  purgeExpiredEntries()
  const key = buildCacheKey(network, account, vault, cursor, limit)
  store.delete(key)
  store.set(key, { data, timestamp: Date.now(), ttlMs })

  const idxKey = buildIndexKey(network, account, vault)
  let keys = index.get(idxKey)
  if (!keys) {
    keys = new Set()
    index.set(idxKey, keys)
  }
  keys.add(key)
  enforcePageLimit()
}

export function invalidateVaultActivityCache(
  account: string,
  vault: string,
  network: StellarNetwork = 'testnet',
): void {
  const idxKey = buildIndexKey(network, account, vault)
  const keys = index.get(idxKey)
  if (keys) {
    for (const key of [...keys]) removeStoreKey(idxKey, key)
  }

  const prefix = `${network}:${account}:${vault}:`
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) store.delete(key)
  }
  index.delete(idxKey)

  generations.set(idxKey, (generations.get(idxKey) ?? 0) + 1)
  for (const [key, entry] of inflight) {
    if (key.startsWith(prefix) && entry.generation === (generations.get(idxKey) ?? 0) - 1) {
      inflight.delete(key)
    }
  }
}

export async function getOrLoadVaultActivityPage(
  network: StellarNetwork,
  account: string,
  vault: string,
  cursor: string | null,
  limit: number,
  loader: () => Promise<VaultActivityPageData>,
  ttlMs: number = DEFAULT_TTL,
): Promise<VaultActivityPageData> {
  const cached = getCachedVaultActivityPage(account, vault, cursor, limit, network)
  if (cached) return cached

  const key = buildCacheKey(network, account, vault, cursor, limit)
  const existing = inflight.get(key)
  if (existing) return existing.promise

  const idxKey = buildIndexKey(network, account, vault)
  const generation = generations.get(idxKey) ?? 0
  const promise = loader()
    .then((data) => {
      if ((generations.get(idxKey) ?? 0) === generation) {
        setCachedVaultActivityPage(account, vault, cursor, limit, data, ttlMs, network)
      }
      return data
    })
    .finally(() => {
      if (inflight.get(key)?.promise === promise) inflight.delete(key)
    })

  const entry: InflightEntry = { promise, generation }
  inflight.set(key, entry)
  return promise
}

export function clearVaultActivityCacheForTests(): void {
  store.clear()
  index.clear()
  inflight.clear()
  generations.clear()
}
