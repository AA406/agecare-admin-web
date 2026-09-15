import { renderHook, act, cleanup } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, it } from 'vitest'
import type { ReactNode } from 'react'
import { useRefresh } from '../lib/queries'
afterEach(cleanup)

it('invalidates the affected module and audit without invalidating unrelated or similarly named paths', async () => {
  const client = new QueryClient()
  const urls = [
    '/support/tickets?page=1',
    '/support/summary',
    '/audit-log?page=1',
    '/support-other',
    '/users',
  ]
  urls.forEach((url) => client.setQueryData([url], { result: true }))
  const { result } = renderHook(() => useRefresh('/support', '/audit-log'), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  })
  await act(async () => {
    await result.current()
  })
  expect(urls.map((url) => client.getQueryState([url])?.isInvalidated)).toEqual([
    true,
    true,
    true,
    false,
    false,
  ])
  client.clear()
})
