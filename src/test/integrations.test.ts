import { describe, expect, it } from 'vitest'
import type { Admin, AdminRole } from '../api/types'
import { parseCancel, parseExtend, parseRefund } from '../features/billing/forms'
import { parseGame, parseNewGame } from '../features/games/forms'
import { parseDocumentReview, parsePoints, parseReview } from '../features/marketplace/forms'
import { FieldError } from '../lib/forms'
import { canAccess } from '../lib/permissions'
import { integrations, reviewPoints } from '../mocks/demo/integrations'
import { seedStore } from '../mocks/demo/store'

const admin = (role: AdminRole): Admin => ({
  id: 'test',
  full_name: 'Persona de prueba',
  email: 'test@example.com',
  mfa_enabled: false,
  role,
})
const rejectedField = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return error instanceof FieldError ? error.field : null
  }
  return null
}

describe('Permisos de los módulos integrados · PB-23 y PB-24', () => {
  it('todo el personal consulta juegos; solo administración y edición los modifican', () => {
    for (const role of ['admin', 'analyst', 'support', 'editor', 'moderator'] as const) {
      expect(canAccess(admin(role), 'games')).toBe(true)
      expect(canAccess(admin(role), 'games', true)).toBe(['admin', 'editor'].includes(role))
    }
  })
  it('análisis y soporte consultan pagos, pero solo administración los opera', () => {
    for (const role of ['admin', 'analyst', 'support'] as const)
      expect(canAccess(admin(role), 'billing')).toBe(true)
    for (const role of ['editor', 'moderator'] as const)
      expect(canAccess(admin(role), 'billing')).toBe(false)
    expect(canAccess(admin('support'), 'billing', true)).toBe(false)
    expect(canAccess(admin('admin'), 'billing', true)).toBe(true)
  })
  it('los reembolsos son exclusivos de administración', () => {
    expect(canAccess(admin('admin'), 'billing_refunds', true)).toBe(true)
    expect(canAccess(admin('support'), 'billing_refunds', true)).toBe(false)
    expect(canAccess(admin('analyst'), 'billing_refunds')).toBe(false)
  })
  it('respeta los permisos de auth/me también en los módulos nuevos', () => {
    expect(canAccess({ ...admin('admin'), permissions: ['games'] }, 'billing')).toBe(false)
  })
})

describe('Formularios de juegos · PB-23', () => {
  const game = {
    title: 'Sopa de letras',
    slug: 'sopa-letras',
    description: '',
    item_type: 'game',
    category: 'Lenguaje',
    target_url: '/static/juegos/sopa-letras/index.html',
    min_tier: 'gratuito',
    featured: false,
  }
  it('envía solo los campos del contrato y nunca el estado de activación', () => {
    expect(parseNewGame({ ...game, is_active: true, role: 'admin' })).toEqual({
      ...game,
      description: null,
    })
    expect(parseGame(game)).not.toHaveProperty('slug')
  })
  it.each(['Sopa Letras', 'sopa_letras', '-sopa', 'compartido'])(
    'rechaza el identificador «%s»',
    (slug) => expect(rejectedField(() => parseNewGame({ ...game, slug }))).toBe('slug'),
  )
  it.each(['juegos/sopa', 'ftp://example.com/juego', 'https://example.com/con espacio'])(
    'rechaza la dirección «%s»',
    (target_url) =>
      expect(rejectedField(() => parseGame({ ...game, target_url }))).toBe('target_url'),
  )
  it('acepta una dirección externa segura', () =>
    expect(parseGame({ ...game, target_url: 'https://example.com/juego' }).target_url).toBe(
      'https://example.com/juego',
    ))
})

describe('Formularios de pagos · PB-24', () => {
  it('la cancelación exige un detalle y un motivo permitido', () => {
    expect(
      parseCancel({ immediate: true, reason: 'fraud', note: 'Contracargo informado' }),
    ).toEqual({
      immediate: true,
      reason: 'fraud',
      note: 'Contracargo informado',
    })
    expect(rejectedField(() => parseCancel({ reason: 'admin', note: 'no' }))).toBe('note')
    expect(rejectedField(() => parseCancel({ reason: 'payment_failed', note: 'detalle' }))).toBe(
      'reason',
    )
  })
  it.each([0, 91, 2.5, null])('rechaza una extensión de %s días', (days) =>
    expect(rejectedField(() => parseExtend({ days, reason: 'Compensación' }))).toBe('days'),
  )
  it('el reembolso no puede superar lo disponible ni tener decimales', () => {
    expect(parseRefund({ amount: 5000, reason: 'Cobro duplicado' }, 9990).amount).toBe(5000)
    for (const amount of [9991, 0, 100.5, null])
      expect(rejectedField(() => parseRefund({ amount, reason: 'Cobro duplicado' }, 9990))).toBe(
        'amount',
      )
  })
})

describe('Formularios de fidelización · Marketplace', () => {
  it('rechazar un documento exige un motivo; aprobarlo no', () => {
    expect(parseDocumentReview({ note: '' }, 'approve')).toEqual({ action: 'approve' })
    expect(rejectedField(() => parseDocumentReview({ note: '' }, 'reject'))).toBe('note')
  })
  it('una reseña lleva calificación entera entre 1 y 5 y omite los campos vacíos', () => {
    expect(
      parseReview(
        { family_name: 'Familia Rojas', rating: 5, comment: '', job_reference: '' },
        'c1',
      ),
    ).toEqual({ caregiver_id: 'c1', family_name: 'Familia Rojas', rating: 5 })
    for (const rating of [0, 6, 4.5, null])
      expect(rejectedField(() => parseReview({ family_name: 'Familia Rojas', rating }, 'c1'))).toBe(
        'rating',
      )
  })
  it('los puntos manuales admiten descuentos, pero no cero ni más de mil', () => {
    expect(parsePoints({ points: -20, note: 'Ajuste por reclamo' }).points).toBe(-20)
    for (const points of [0, 1001, 1.5, null])
      expect(rejectedField(() => parsePoints({ points, note: 'Ajuste por reclamo' }))).toBe(
        'points',
      )
  })
})

describe('Datos de demostración de los módulos integrados', () => {
  const call = (path: string, method = 'GET', body = {}, query = '') =>
    integrations({
      path,
      method,
      params: new URLSearchParams(query),
      body,
      store,
      admin: admin('admin'),
    })?.result as Record<string, unknown>
  const store = seedStore()
  it('aplica las reglas de puntos del servicio', () =>
    expect([5, 4, 3, 2, 1].map(reviewPoints)).toEqual([15, 15, 10, 5, -5]))
  it('el listado de juegos no está paginado y la activación es una acción aparte', () => {
    const list = call('/games-apps/') as unknown as { id: string; is_active: boolean }[]
    expect(Array.isArray(list)).toBe(true)
    const inactive = list.find((g) => !g.is_active)!
    expect(call(`/games-apps/${inactive.id}/toggle`, 'POST').is_active).toBe(true)
  })
  it('un reembolso parcial actualiza el cobro y lo que queda disponible', () => {
    const charges = call('/billing/charges', 'GET', {}, 'status=authorized') as {
      items: { id: string; amount: number }[]
    }
    const charge = charges.items[0]
    call(`/billing/charges/${charge.id}/refunds`, 'POST', { amount: 1000, reason: 'Prueba' })
    const detail = call(`/billing/charges/${charge.id}`) as {
      charge: { status: string }
      refundable_amount: number
    }
    expect(detail.charge.status).toBe('partially_refunded')
    expect(detail.refundable_amount).toBe(charge.amount - 1000)
    expect(() =>
      call(`/billing/charges/${charge.id}/refunds`, 'POST', { amount: charge.amount, reason: 'x' }),
    ).toThrow(/supera/)
  })
  it('archivar una reseña la saca de la valoración y del ranking', () => {
    const ranking = () =>
      (
        call('/marketplace/caregivers/ranking') as {
          items: { caregiver_id: string; points: number }[]
        }
      ).items
    const before = ranking().find((c) => c.caregiver_id === 'demo-caregiver-1')!.points
    call('/marketplace/reviews/demo-review-1-0', 'PATCH', { archived: true })
    expect(ranking().find((c) => c.caregiver_id === 'demo-caregiver-1')!.points).toBeLessThan(
      before,
    )
  })
  it('deja pasar al flujo general las rutas que no son de estos módulos', () => {
    expect(
      integrations({
        path: '/marketplace/caregivers',
        method: 'GET',
        params: new URLSearchParams(),
        body: {},
        store,
        admin: admin('admin'),
      }),
    ).toBeUndefined()
    expect(
      integrations({
        path: '/marketplace/caregivers/demo-caregiver-1',
        method: 'GET',
        params: new URLSearchParams(),
        body: {},
        store,
        admin: admin('admin'),
      }),
    ).toBeUndefined()
  })
})
