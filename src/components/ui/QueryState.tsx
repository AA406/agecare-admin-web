import type { ReactNode } from 'react'

import type { UseQueryResult } from '@tanstack/react-query'

import { Loading } from './Loading'
import { ErrorNotice } from './ErrorNotice'
export function QueryState<T>({
  query,
  children,
}: {
  query: UseQueryResult<T, Error>
  children: (data: T) => ReactNode
}) {
  if (query.isPending) return <Loading />
  if (query.isError)
    return (
      <ErrorNotice
        error={query.error}
        retry={() => {
          void query.refetch()
        }}
      />
    )
  return children(query.data)
}
