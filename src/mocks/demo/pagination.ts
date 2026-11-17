import type { Row } from './store'

export function paginate(rows: Row[], params: URLSearchParams) {
  const page = Number(params.get('page') || 1),
    page_size = Number(params.get('page_size') || 10)
  return {
    items: rows.slice((page - 1) * page_size, page * page_size),
    total: rows.length,
    page,
    page_size,
  }
}
