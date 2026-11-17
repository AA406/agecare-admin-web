// Operaciones simuladas de los módulos integrados en el Sprint 4: juegos, pagos y fidelización.
// Reproducen la forma de las respuestas del servicio; las reglas de negocio reales viven en el backend.
import { ApiError } from '../../api/errors'
import type { Admin } from '../../api/types'
import { paginate } from './pagination'
import type { Row, Store } from './store'
import { ago, id, now } from './utils'

interface Call {
  path: string
  method: string
  params: URLSearchParams
  body: Row
  store: Store
  admin: Admin
}
const notFound = () => new ApiError('No se encontró el registro.', 404, 'NOT_FOUND')
const find = (rows: Row[], key: string, field = 'id') => {
  const row = rows.find((r) => r[field] === key)
  if (!row) throw notFound()
  return row
}
const byParams = (rows: Row[], params: URLSearchParams, map: Record<string, string>) =>
  rows.filter((r) =>
    Object.entries(map).every(
      ([param, field]) => !params.has(param) || String(r[field]) === params.get(param),
    ),
  )
const search = (rows: Row[], params: URLSearchParams, fields: string[]) => {
  const q = params.get('q')?.toLowerCase()
  return q
    ? rows.filter((r) =>
        fields.some((f) =>
          String(r[f] ?? '')
            .toLowerCase()
            .includes(q),
        ),
      )
    : rows
}

function games({ path, method, params, body, store, admin }: Call) {
  const rows = store['/games-apps']
  const [, , key, action] = path.split('/')
  if (!key) {
    if (method === 'GET')
      return byParams(rows, params, { item_type: 'item_type', is_active: 'is_active' })
    if (rows.some((r) => r.slug === body.slug))
      throw new ApiError('Ya existe un elemento con este slug.', 400)
    const created = {
      ...body,
      id: id(),
      is_active: false,
      resource_kind: String(body.target_url).startsWith('/') ? 'local' : 'external',
      created_at: now(),
      updated_at: now(),
      created_by_name: admin.full_name,
    }
    rows.unshift(created)
    return created
  }
  const row = find(rows, key)
  if (action === 'toggle') Object.assign(row, { is_active: !row.is_active, updated_at: now() })
  else if (method === 'PUT') Object.assign(row, body, { updated_at: now() })
  else if (method !== 'GET') throw notFound()
  return row
}

function billingSummary(store: Store) {
  const subs = store['/billing/subscriptions']
  const charges = store['/billing/charges']
  const live = subs.filter((s) => ['active', 'past_due'].includes(String(s.status)))
  const count = (status: string) => subs.filter((s) => s.status === status).length
  const paid = charges.filter((c) =>
    ['authorized', 'refunded', 'partially_refunded'].includes(String(c.status)),
  )
  const failed = charges.filter((c) => c.status === 'failed').length
  const gross = paid.reduce((sum, c) => sum + Number(c.amount), 0)
  const refunded = paid.reduce((sum, c) => sum + Number(c.refunded_amount), 0)
  const upcoming = subs.filter((s) => s.status === 'active' && !s.cancel_at_period_end)
  return {
    currency_code: 'CLP',
    mrr: live.reduce((sum, s) => sum + Number(s.price_amount), 0),
    plans: ['gold', 'platinum', 'provider'].map((plan) => {
      const ofPlan = live.filter((s) => s.plan_code === plan)
      return {
        plan_code: plan,
        plan_name: String(ofPlan[0]?.plan_name || plan),
        active: ofPlan.filter((s) => s.status === 'active').length,
        past_due: ofPlan.filter((s) => s.status === 'past_due').length,
        mrr: ofPlan.reduce((sum, s) => sum + Number(s.price_amount), 0),
      }
    }),
    subscriptions: {
      active: count('active'),
      past_due: count('past_due'),
      incomplete: count('incomplete'),
      cancel_scheduled: subs.filter((s) => s.cancel_at_period_end).length,
      canceled_30d: count('canceled'),
      started_30d: subs.length,
    },
    charges_30d: {
      approved: paid.length,
      failed,
      approval_rate: paid.length + failed ? paid.length / (paid.length + failed) : null,
      gross_revenue: gross,
      refunded,
      net_revenue: gross - refunded,
    },
    upcoming_7d: {
      count: upcoming.length,
      amount: upcoming.reduce((sum, s) => sum + Number(s.price_amount), 0),
    },
    unresolved_charges: charges.filter((c) => c.status === 'unknown').length,
    gateway: 'demostración',
    computed_at: now(),
  }
}

function billing({ path, method, params, body, store, admin }: Call) {
  const subs = store['/billing/subscriptions']
  const charges = store['/billing/charges']
  const refunds = store['/billing/refunds']
  const [, , resource, key, action] = path.split('/')
  if (resource === 'summary') return billingSummary(store)
  if (resource === 'subscriptions') {
    if (!key)
      return paginate(
        search(byParams(subs, params, { status: 'status', plan: 'plan_code' }), params, [
          'user_email',
          'user_name',
        ]),
        params,
      )
    const sub = find(subs, key)
    if (method === 'GET')
      return {
        subscription: sub,
        charges: charges.filter((c) => c.subscription_id === sub.id),
        events: [
          {
            id: 1,
            type: 'subscription.created',
            actor_type: 'user',
            charge_id: null,
            created_at: sub.created_at,
          },
        ],
      }
    if (['canceled', 'expired'].includes(String(sub.status)))
      throw new ApiError('La suscripción ya terminó.', 409, 'INVALID_TRANSITION')
    if (action === 'cancel') {
      const immediate = Boolean(body.immediate) || sub.status !== 'active'
      Object.assign(
        sub,
        immediate
          ? {
              status: 'canceled',
              status_name: 'Cancelada',
              canceled_at: now(),
              next_charge_at: null,
            }
          : { cancel_at_period_end: true },
        { cancel_reason: body.reason, cancel_note: body.note },
      )
      return sub
    }
    if (action === 'extend') {
      const end = new Date(String(sub.current_period_end)).getTime() + Number(body.days) * 86400000
      const next = new Date(end).toISOString()
      return Object.assign(sub, { current_period_end: next, next_charge_at: next })
    }
    if (action === 'retry-charge') {
      if (sub.status !== 'past_due')
        throw new ApiError(
          'Solo se reintenta el cobro de suscripciones en mora.',
          409,
          'NOT_PAST_DUE',
        )
      const charge = demoCharge(sub, charges.length, 'manual', 'authorized', 0)
      charges.unshift(charge)
      Object.assign(sub, { status: 'active', status_name: 'Activa', retry_count: 0 })
      return charge
    }
    throw notFound()
  }
  if (resource === 'charges') {
    if (!key)
      return paginate(
        search(byParams(charges, params, { status: 'status', kind: 'kind' }), params, [
          'buy_order',
          'user_email',
        ]),
        params,
      )
    const charge = find(charges, key)
    const paid = ['authorized', 'partially_refunded'].includes(String(charge.status))
    const refundable = paid ? Number(charge.amount) - Number(charge.refunded_amount) : 0
    if (method === 'GET')
      return {
        charge,
        refunds: refunds.filter((r) => r.charge_id === charge.id),
        refundable_amount: refundable,
      }
    if (action === 'refunds') {
      const amount = Number(body.amount)
      if (!(amount > 0) || amount > refundable)
        throw new ApiError('El monto supera lo disponible para reembolsar.', 422, 'REFUND_EXCEEDS')
      const refund = {
        id: id(),
        charge_id: charge.id,
        amount,
        status: 'succeeded',
        refund_type: amount === Number(charge.amount) ? 'REVERSED' : 'NULLIFIED',
        reason: body.reason,
        failure_message: null,
        requested_by_name: admin.full_name,
        created_at: now(),
      }
      refunds.push(refund)
      const total = Number(charge.refunded_amount) + amount
      Object.assign(charge, {
        refunded_amount: total,
        status: total === Number(charge.amount) ? 'refunded' : 'partially_refunded',
      })
      return refund
    }
  }
  throw notFound()
}

// Mismas reglas que `app/loyalty.py`: 10 por el trabajo, +5 con 4–5 estrellas, −5 con 2 y −15 con 1.
export const reviewPoints = (rating: number) =>
  10 + (rating >= 4 ? 5 : rating === 2 ? -5 : rating === 1 ? -15 : 0)

function recalc(store: Store, caregiver: Row) {
  const active = store['/marketplace/reviews'].filter(
    (r) => r.caregiver_id === caregiver.caregiver_id && !r.archived_at,
  )
  Object.assign(caregiver, {
    reviews_count: active.length,
    rating_avg: active.length
      ? active.reduce((sum, r) => sum + Number(r.rating), 0) / active.length
      : null,
  })
}
const totalPoints = (store: Store, caregiverId: unknown) =>
  store['/marketplace/reviews']
    .filter((r) => r.caregiver_id === caregiverId && !r.archived_at)
    .reduce((sum, r) => sum + Number(r.points_awarded), 0) +
  store['/marketplace/points']
    .filter((p) => p.caregiver_id === caregiverId)
    .reduce((sum, p) => sum + Number(p.points), 0)

function loyalty({ path, method, params, body, store, admin }: Call) {
  const caregivers = store['/marketplace/caregivers']
  const reviews = store['/marketplace/reviews']
  const parts = path.split('/')
  if (parts[2] === 'reviews') {
    if (!parts[3]) {
      const caregiver = find(caregivers, String(body.caregiver_id), 'caregiver_id')
      if (caregiver.status !== 'approved')
        throw new ApiError(
          'Solo se puede reseñar a cuidadoras con perfil aprobado.',
          409,
          'CAREGIVER_NOT_APPROVED',
        )
      const review = {
        comment: null,
        job_reference: null,
        ...body,
        id: id(),
        points_awarded: reviewPoints(Number(body.rating)),
        created_at: now(),
        archived_at: null,
        archived_by_name: null,
      }
      reviews.unshift(review)
      recalc(store, caregiver)
      return review
    }
    const review = find(reviews, parts[3])
    const caregiver = find(caregivers, String(review.caregiver_id), 'caregiver_id')
    if (method === 'DELETE') store['/marketplace/reviews'] = reviews.filter((r) => r !== review)
    else
      Object.assign(review, {
        archived_at: body.archived ? now() : null,
        archived_by_name: body.archived ? admin.full_name : null,
      })
    recalc(store, caregiver)
    return method === 'DELETE' ? undefined : review
  }
  if (parts[3] === 'ranking')
    return paginate(
      caregivers
        .filter((c) => c.status === 'approved')
        .map((c) => ({ ...c, points: totalPoints(store, c.caregiver_id) }))
        .sort((a, b) => b.points - a.points)
        .map((c, i) => ({ ...c, rank: i + 1 })),
      params,
    )
  const caregiver = find(caregivers, parts[3], 'caregiver_id')
  if (parts[4] === 'reviews')
    return paginate(
      reviews.filter((r) => r.caregiver_id === caregiver.caregiver_id),
      params,
    )
  if (parts[4] === 'points') {
    if (caregiver.status !== 'approved')
      throw new ApiError(
        'Solo se pueden otorgar puntos a cuidadoras con perfil aprobado.',
        409,
        'CAREGIVER_NOT_APPROVED',
      )
    store['/marketplace/points'].push({ caregiver_id: caregiver.caregiver_id, points: body.points })
    return {
      caregiver_id: caregiver.caregiver_id,
      points_awarded: body.points,
      reason: body.reason,
      total_points: totalPoints(store, caregiver.caregiver_id),
      created_at: now(),
    }
  }
  // /marketplace/caregivers/{id}/documents/{tipo}/review
  const documents = caregiver.documents as Row[]
  const document = find(documents, parts[5], 'doc_type')
  if (document.status !== 'pending' && !document.pending_file_url)
    throw new ApiError(
      'Este documento ya fue revisado y no tiene cambios pendientes.',
      409,
      'NOTHING_TO_REVIEW',
    )
  Object.assign(document, {
    status: body.action === 'approve' || document.pending_file_url ? 'approved' : 'rejected',
    pending_file_url: null,
    pending_filename: null,
    review_note: body.note || null,
    reviewed_at: now(),
    reviewed_by_name: admin.full_name,
  })
  const approved = documents.filter((d) => d.status === 'approved').map((d) => d.doc_type)
  Object.assign(caregiver, {
    certifications_verified: ['id_card', 'background_check'].every((t) => approved.includes(t)),
    pending_documents: documents.filter((d) => d.status === 'pending' || d.pending_file_url).length,
  })
  return document
}

const LOYALTY =
  /^\/marketplace\/(reviews(\/[^/]+)?|caregivers\/(ranking|[^/]+\/(reviews|points|documents\/[^/]+\/review)))$/

// Devuelve `undefined` cuando la ruta no pertenece a estos módulos y debe atenderla el flujo general.
export function integrations(call: Call): { result: unknown } | undefined {
  if (call.path.startsWith('/games-apps')) return { result: games(call) }
  if (call.path.startsWith('/billing/')) return { result: billing(call) }
  if (LOYALTY.test(call.path)) return { result: loyalty(call) }
  return undefined
}

function demoCharge(sub: Row, index: number, kind: string, status: string, daysAgo: number): Row {
  return {
    id: `demo-charge-${index}`,
    subscription_id: sub.id,
    plan_code: sub.plan_code,
    kind,
    buy_order: `AGC-${String(1200 + index)}`,
    amount: sub.price_amount,
    refunded_amount: 0,
    currency_code: 'CLP',
    status,
    period_start: ago(daysAgo),
    period_end: ago(daysAgo - 30),
    card_last4: '6623',
    authorization_code: status === 'authorized' ? '1213' : null,
    transaction_date: ago(daysAgo),
    failure_message: status === 'failed' ? 'El emisor de la tarjeta rechazó el pago.' : null,
    failure_code: status === 'failed' ? 'TBK_REJECTED' : null,
    attempt: 1,
    user_email: sub.user_email,
    created_at: ago(daysAgo),
  }
}

export function seedIntegrations(): Store {
  const plans = [
    ['gold', 'Dorado', 9990],
    ['platinum', 'Platino', 19990],
    ['provider', 'Proveedor', 14990],
  ] as const
  const people = [
    'Elena Vargas',
    'Carlos Muñoz',
    'Isabel Torres',
    'Jorge Silva',
    'Rosa Díaz',
    'Francisca León',
  ]
  const statuses = [
    ['active', 'Activa'],
    ['active', 'Activa'],
    ['past_due', 'En mora'],
    ['active', 'Activa'],
    ['canceled', 'Cancelada'],
    ['incomplete', 'Pendiente de pago'],
  ] as const
  const subscriptions: Row[] = people.map((name, i) => {
    const [plan_code, plan_name, price_amount] = plans[i % 3]
    const [status, status_name] = statuses[i]
    const live = status === 'active' || status === 'past_due'
    return {
      id: `demo-subscription-${i}`,
      plan_code,
      plan_name,
      status,
      status_name,
      price_amount,
      currency_code: 'CLP',
      current_period_start: ago(12 + i),
      current_period_end: ago(i - 18),
      next_charge_at: live ? ago(i - 18) : null,
      cancel_at_period_end: false,
      retry_count: status === 'past_due' ? 1 : 0,
      started_at: ago(72 + i),
      canceled_at: status === 'canceled' ? ago(3) : null,
      cancel_reason: status === 'canceled' ? 'user_request' : null,
      cancel_note: status === 'canceled' ? 'Solicitud por correo.' : null,
      payment_method:
        status === 'incomplete'
          ? null
          : {
              id: `demo-card-${i}`,
              card_type: 'Visa',
              card_last4: '6623',
              status: 'active',
              provider: 'demo',
            },
      user_id: `demo-user-${i}`,
      user_email: `usuario${i + 1}@example.com`,
      user_name: name,
      created_at: ago(72 + i),
    }
  })
  const charges = subscriptions
    .filter((s) => s.status !== 'incomplete')
    .map((s, i) =>
      demoCharge(
        s,
        i,
        i ? 'renewal' : 'initial',
        s.status === 'past_due' ? 'failed' : 'authorized',
        12 + i,
      ),
    )
  const families = ['Familia Vargas', 'Familia Muñoz', 'Familia Torres']
  return {
    '/games-apps': [
      ['Memoria de parejas', 'memoria', 'Memoria', 'gratuito'],
      ['Sopa de letras', 'sopa-letras', 'Lenguaje', 'gratuito'],
      ['Sudoku', 'sudoku', 'Lógica', 'dorado'],
      ['Trivia de recuerdos', 'trivia', 'Memoria', 'gratuito'],
      ['Rompecabezas', 'rompecabezas', 'Atención', 'dorado'],
      ['Secuencia de luces', 'secuencia-luces', 'Atención', 'platino'],
    ].map(([title, slug, category, min_tier], i) => ({
      id: `demo-game-${i}`,
      title,
      slug,
      description: 'Juego de estimulación cognitiva del catálogo de AgeCare.',
      item_type: 'game',
      category,
      target_url: `/static/juegos/${slug}/index.html`,
      is_active: i < 4,
      min_tier,
      featured: i === 0,
      resource_kind: 'local',
      created_at: ago(20 + i),
      updated_at: ago(i),
      created_by_name: 'Ana Martínez',
    })),
    '/billing/subscriptions': subscriptions,
    '/billing/charges': charges,
    '/billing/refunds': [],
    '/marketplace/points': [],
    '/marketplace/reviews': [1, 2, 3].flatMap((c) =>
      families.slice(0, c).map((family_name, i) => {
        const rating = 5 - ((c + i) % 2)
        return {
          id: `demo-review-${c}-${i}`,
          caregiver_id: `demo-caregiver-${c}`,
          family_name,
          rating,
          comment: 'Muy atenta y puntual durante todo el servicio.',
          job_reference: 'Acompañamiento diurno',
          points_awarded: reviewPoints(rating),
          created_at: ago(c + i + 2),
          archived_at: null,
          archived_by_name: null,
        }
      }),
    ),
  }
}

// Campos de la ficha (documentos y correo) que el listado del servicio no entrega.
export function caregiverFile(index: number, approved: boolean): Row {
  const documents = ['id_card', 'background_check', 'certificate'].map((doc_type, i) => ({
    doc_type,
    file_url: `https://example.com/documentos/${doc_type}-${index}.pdf`,
    original_filename: `${doc_type}.pdf`,
    uploaded_at: ago(index + 2),
    status: approved || i === 0 ? 'approved' : 'pending',
    pending_file_url: null,
    pending_filename: null,
    review_note: null,
    reviewed_at: approved || i === 0 ? ago(index + 1) : null,
    reviewed_by_name: approved || i === 0 ? 'Ana Martínez' : null,
  }))
  return {
    email: `cuidadora${index + 1}@example.com`,
    photo_url: null,
    documents,
    certifications_verified: approved,
    pending_documents: documents.filter((d) => d.status === 'pending').length,
  }
}
