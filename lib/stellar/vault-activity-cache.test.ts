import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  clearVaultActivityCacheForTests,
  getCachedVaultActivityPage,
  getOrLoadVaultActivityPage,
  invalidateVaultActivityCache,
  setCachedVaultActivityPage,
  type VaultActivityPageData,
} from './vault-activity-cache'

const account = 'GAGZSSVI7IJ7G4B57SCOPHFYV3YSS76ONOC22XOOEF47SP4OZJPG4BXS'
const vault = 'CAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'

const page = (marker: string): VaultActivityPageData => ({
  entries: [],
  nextCursor: marker,
  hasMore: marker !== null,
})

describe('vault activity cache', () => {
  it('coalesces identical concurrent misses', async () => {
    clearVaultActivityCacheForTests()
    let scans = 0
    const loader = async () => {
      scans += 1
      await new Promise((resolve) => setTimeout(resolve, 10))
      return page('next')
    }

    const [a, b, c] = await Promise.all([
      getOrLoadVaultActivityPage('testnet', account, vault, null, 20, loader),
      getOrLoadVaultActivityPage('testnet', account, vault, null, 20, loader),
      getOrLoadVaultActivityPage('testnet', account, vault, null, 20, loader),
    ])

    assert.equal(scans, 1)
    assert.deepEqual(a, b)
    assert.deepEqual(a, c)
  })

  it('uses separate keys for network, cursor, and limit', () => {
    clearVaultActivityCacheForTests()
    setCachedVaultActivityPage(account, vault, null, 20, page('first'), 25_000, 'testnet')
    setCachedVaultActivityPage(account, vault, 'cursor-a', 20, page('cursor-a-next'), 25_000, 'testnet')
    setCachedVaultActivityPage(account, vault, null, 50, page('limit-50'), 25_000, 'testnet')
    setCachedVaultActivityPage(account, vault, null, 20, page('mainnet'), 25_000, 'mainnet')

    assert.equal(getCachedVaultActivityPage(account, vault, null, 20, 'testnet')?.nextCursor, 'first')
    assert.equal(getCachedVaultActivityPage(account, vault, 'cursor-a', 20, 'testnet')?.nextCursor, 'cursor-a-next')
    assert.equal(getCachedVaultActivityPage(account, vault, null, 50, 'testnet')?.nextCursor, 'limit-50')
    assert.equal(getCachedVaultActivityPage(account, vault, null, 20, 'mainnet')?.nextCursor, 'mainnet')
  })

  it('evicts the oldest page and cleans its account/vault index', () => {
    clearVaultActivityCacheForTests()
    for (let i = 0; i < 501; i += 1) {
      setCachedVaultActivityPage(account, vault, `cursor-${i}`, 20, page(String(i)), 25_000, 'testnet')
    }

    assert.equal(getCachedVaultActivityPage(account, vault, 'cursor-0', 20, 'testnet'), null)
    assert.equal(getCachedVaultActivityPage(account, vault, 'cursor-500', 20, 'testnet')?.nextCursor, '500')

    invalidateVaultActivityCache(account, vault, 'testnet')
    assert.equal(getCachedVaultActivityPage(account, vault, 'cursor-500', 20, 'testnet'), null)
  })

  it('removes expired entries and recovers after failure', async () => {
    clearVaultActivityCacheForTests()
    setCachedVaultActivityPage(account, vault, null, 20, page('expired'), 1, 'testnet')
    await new Promise((resolve) => setTimeout(resolve, 5))
    assert.equal(getCachedVaultActivityPage(account, vault, null, 20, 'testnet'), null)

    let attempts = 0
    const loader = async () => {
      attempts += 1
      if (attempts === 1) throw new Error('Horizon unavailable')
      return page('recovered')
    }

    await assert.rejects(
      getOrLoadVaultActivityPage('testnet', account, vault, null, 20, loader),
      /Horizon unavailable/,
    )
    const recovered = await getOrLoadVaultActivityPage(
      'testnet',
      account,
      vault,
      null,
      20,
      loader,
    )
    assert.equal(recovered.nextCursor, 'recovered')
  })

  it('does not let an invalidated in-flight read repopulate the cache', async () => {
    clearVaultActivityCacheForTests()
    let resolveOld!: (data: VaultActivityPageData) => void
    const oldRead = getOrLoadVaultActivityPage(
      'testnet',
      account,
      vault,
      null,
      20,
      () =>
        new Promise((resolve) => {
          resolveOld = resolve
        }),
    )

    invalidateVaultActivityCache(account, vault, 'testnet')

    let newScans = 0
    const newRead = await getOrLoadVaultActivityPage(
      'testnet',
      account,
      vault,
      null,
      20,
      async () => {
        newScans += 1
        return page('fresh')
      },
    )
    assert.equal(newRead.nextCursor, 'fresh')
    assert.equal(newScans, 1)

    resolveOld(page('stale'))
    await oldRead

    assert.equal(
      getCachedVaultActivityPage(account, vault, null, 20, 'testnet')?.nextCursor,
      'fresh',
    )
  })
})
