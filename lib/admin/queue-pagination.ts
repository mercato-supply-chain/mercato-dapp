export const ADMIN_QUEUE_PAGE_SIZE = 25

export function normalizeQueuePage(value?: string | number): number {
  const page = Number(value)
  return Number.isSafeInteger(page) && page > 0 && page <= 1_000_000 ? page : 1
}

export function queuePageHref(basePath: string, company: string | null, sort: string, page: number) {
  const params = new URLSearchParams({ sort, page: String(page) })
  if (company) params.set('company', company)
  return `${basePath}?${params}`
}
