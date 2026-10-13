import { cleanup, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import Commercial from '../features/commercial/Page'
import type { Registrations } from '../api/types'

const url = '/metrics/commercial/registrations?period=today'
const registrations = (buckets: Registrations['buckets'], signups: number[]): Registrations => ({
  period: { key: 'today', start_date: '2026-10-11', end_date: '2026-10-11' },
  granularity: 'hour',
  buckets,
  signups,
  cancellations: signups.map(() => 0),
  computed_at: '2026-10-11T12:00:00Z',
})
function mount(data: Registrations) {
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: Infinity, retry: false } },
  })
  client.setQueryData([url], data)
  render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/comercial?period=today']}>
        <Commercial />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
// Las demás consultas de la página quedan cargando; solo interesa el gráfico de altas y bajas.
beforeEach(() =>
  vi.stubGlobal(
    'fetch',
    vi.fn(() => new Promise(() => {})),
  ),
)
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('shows an empty state instead of zero sign-ups when the period has no intervals (OBS-05)', () => {
  mount(registrations([], []))
  expect(screen.getByText('Sin registros en este período')).toBeInTheDocument()
  expect(screen.queryByText('altas en el período')).not.toBeInTheDocument()
})

it('keeps the sign-up total when the period has intervals', () => {
  mount(
    registrations(
      [
        { label: '09:00', start: '2026-10-11T09:00:00Z', end: '2026-10-11T10:00:00Z' },
        { label: '10:00', start: '2026-10-11T10:00:00Z', end: '2026-10-11T11:00:00Z' },
      ],
      [0, 0],
    ),
  )
  expect(screen.getByText('altas en el período')).toBeInTheDocument()
  expect(screen.queryByText('Sin registros en este período')).not.toBeInTheDocument()
})
