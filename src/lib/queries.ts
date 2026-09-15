import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api, ApiError } from '../api/client'
export function useApi<T>(url: string, options?: { enabled?: boolean; refetchInterval?: number }) {
  return useQuery<T, Error>({
    queryKey: [url],
    queryFn: ({ signal }) => api.get<T>(url, signal),
    ...options,
  })
}
export const queryDefaults = {
  queries: {
    staleTime: 30000,
    refetchOnWindowFocus: true,
    retry: (count: number, error: Error) =>
      !(error instanceof ApiError && error.status >= 400 && error.status < 500) && count < 1,
  },
  mutations: { retry: false },
}
export function isQueryInScope(key: readonly unknown[], scopes: readonly string[]) {
  if (typeof key[0] !== 'string') return false
  const path = key[0].split('?')[0]
  return scopes.some((scope) => path === scope || path.startsWith(scope + '/'))
}
export function useRefresh(...scopes: string[]) {
  const client = useQueryClient()
  return () =>
    client.invalidateQueries(
      scopes.length ? { predicate: (query) => isQueryInScope(query.queryKey, scopes) } : undefined,
    )
}
export function useDebounce<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(timer)
  }, [value, delay])
  return debounced
}
