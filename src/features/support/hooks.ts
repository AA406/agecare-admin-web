import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { queryString } from '../../api/client'
import type { Page, SupportSummary, Ticket } from '../../api/types'
import { useApi, useDebounce } from '../../lib/queries'

export function useSupportTickets() {
  const [params, setParams] = useSearchParams()
  const search = params.get('q') || ''
  const q = useDebounce(search)
  const [create, setCreate] = useState(false)
  const [detail, setDetail] = useState<string | null>(null)
  const page = Math.max(1, Math.floor(Number(params.get('page')) || 1))
  const status = params.get('status') || ''
  const priority = params.get('priority') || ''
  const order = params.get('order') || '-created_at'
  const tickets = useApi<Page<Ticket>>(
    '/support/tickets' + queryString({ page, page_size: 10, status, priority, q, order }),
  )
  const summary = useApi<SupportSummary>('/support/summary')
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setParams(next, { replace: true })
  }
  return {
    search,
    create,
    setCreate,
    detail,
    setDetail,
    page,
    status,
    priority,
    order,
    tickets,
    summary,
    update,
  }
}
