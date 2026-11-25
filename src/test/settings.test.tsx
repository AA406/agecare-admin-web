import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { setSession } from '../api/client'
import type { Setting } from '../api/types'
import Settings from '../features/settings/Page'

const churn = (days: number, version: number): Setting => ({
  key: 'churn_definition',
  value: { inactive_days: days },
  schema: {
    type: 'object',
    required: ['inactive_days'],
    properties: { inactive_days: { type: 'integer', minimum: 7, maximum: 365 } },
  },
  description: 'Días de inactividad para considerar churn además de la baja explícita',
  updated_by: null,
  updated_at: '2026-11-25T19:00:00Z',
  version,
})
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute('open')
  }
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  setSession(null)
})

describe('Configuración · CP-S4-CFG-01', () => {
  it('muestra el valor guardado aunque la consulta inmediata devuelva aún el anterior · OBS-09', async () => {
    setSession({
      access_token: 'a',
      refresh_token: 'r',
      admin: { id: '1', full_name: 'Admin', email: 'a@b.c', role: 'admin', mfa_enabled: false },
    })
    // El servicio confirma la versión 2, pero las lecturas siguientes todavía entregan la versión 1.
    const fetcher = vi.fn(async (url: string, init?: RequestInit) =>
      init?.method === 'PUT'
        ? json(churn(61, 2))
        : url.includes('/audit-log')
          ? json({ items: [], total: 0, page: 1, page_size: 25 })
          : json({ settings: [churn(60, 1)] }),
    )
    vi.stubGlobal('fetch', fetcher)
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <Settings />
        </MemoryRouter>
      </QueryClientProvider>,
    )
    const card = (await screen.findByText('Definición de bajas')).closest(
      'section, article, div.card',
    ) as HTMLElement
    // OBS-10: la etiqueta es legible, no el nombre técnico del campo.
    expect(within(document.body).getAllByText('Días de inactividad').length).toBeGreaterThan(0)
    expect(screen.queryByText('inactive days')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: /Editar parámetro/ }))
    fireEvent.change(screen.getByLabelText(/Días de inactividad/), { target: { value: '61' } })
    fireEvent.change(screen.getByLabelText(/Motivo del cambio/), {
      target: { value: 'Prueba OBS-09' },
    })
    fireEvent.submit(screen.getByRole('button', { name: /Guardar cambios/ }).closest('form')!)

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    await waitFor(() => expect(within(card ?? document.body).getByText('61')).toBeInTheDocument())
    expect(screen.getByText(/Versión 2/)).toBeInTheDocument()
    const put = fetcher.mock.calls.find(([, init]) => init?.method === 'PUT')!
    expect(JSON.parse(String(put[1]!.body))).toMatchObject({
      value: { inactive_days: 61 },
      version: 1,
    })
  })
})
