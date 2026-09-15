import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Page } from '../api/types'
import { queryString } from '../api/client'
import { useApi, useDebounce } from '../lib/queries'
import { Card, DataTable, Filter, Pagination, QueryState, SearchBox } from './ui'
import type { Column } from './ui'
export function Collection<T>({
  url,
  columns,
  rowKey,
  caption,
  filters = [],
  searchable = true,
  extra,
}: {
  url: string
  columns: Column<T>[]
  rowKey: (row: T) => string
  caption: string
  filters?: {
    name: string
    label: string
    options: { value: string; label: string }[]
    initial?: string
  }[]
  searchable?: boolean
  extra?: ReactNode
}) {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const q = useDebounce(search)
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(filters.map((f) => [f.name, f.initial || ''])),
  )
  const query = useApi<Page<T>>(
    `${url}${queryString({ page, page_size: 10, q: searchable ? q : undefined, ...values })}`,
  )
  return (
    <Card className="list-card">
      <div className="list-toolbar">
        {searchable && (
          <SearchBox
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder={`Buscar en ${caption.toLowerCase()}…`}
          />
        )}
        <div className="filters">
          {filters.map((filter) => (
            <Filter
              key={filter.name}
              label={filter.label}
              value={values[filter.name] || ''}
              options={filter.options}
              onChange={(v) => {
                setValues((current) => ({ ...current, [filter.name]: v }))
                setPage(1)
              }}
            />
          ))}
          {extra}
        </div>
      </div>
      <QueryState query={query}>
        {(d) => (
          <>
            <DataTable caption={caption} rows={d.items} rowKey={rowKey} columns={columns} />
            <Pagination total={d.total} page={page} onChange={setPage} />
          </>
        )}
      </QueryState>
    </Card>
  )
}
