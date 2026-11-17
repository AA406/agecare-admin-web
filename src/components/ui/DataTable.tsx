import type { ReactNode } from 'react'

import { Empty } from './Empty'
export interface Column<T> {
  header: string
  render: (row: T) => ReactNode
  className?: string
}
export function DataTable<T>({
  columns,
  rows,
  rowKey,
  caption,
  empty,
}: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  caption: string
  // Mensaje propio cuando la tabla no es un listado filtrable (por ejemplo, dentro de una ficha).
  empty?: ReactNode
}) {
  if (!rows.length) return empty ?? <Empty />
  return (
    <div className="table-scroll">
      <table>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.header} scope="col" className={c.className}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={rowKey(row)}>
              {columns.map((c) => (
                <td key={c.header} className={c.className}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
