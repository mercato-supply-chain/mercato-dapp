import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createClient } from '@supabase/supabase-js'
import { fetchDealsBrowseMeta } from './browse'

test('browse metadata uses one RPC and keeps the original summary and category order', async () => {
  const requests: string[] = []
  const client = createClient('https://example.test', 'test-key', {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input) => {
        requests.push(String(input))
        return Response.json({
          total: 1010,
          open_count: 1002,
          expired: 2,
          active: 2,
          completed: 2,
          total_value: 1265.25,
          categories: ['apple', 'Zinc', 'Árbol'],
        })
      },
    },
  })

  const meta = await fetchDealsBrowseMeta(client)
  assert.deepEqual(requests, ['https://example.test/rest/v1/rpc/deals_browse_meta'])
  assert.deepEqual(meta, {
    summary: { total: 1010, open: 1002, expired: 2, active: 2, completed: 2, totalValue: 1265.25 },
    categories: ['Zinc', 'apple', 'Árbol'],
  })
})
