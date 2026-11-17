import { ApiError } from '../../api/errors'
import { getSession, getSessionVersion } from '../../api/session'
import { canAccess, incidentNextStatuses, ticketTransitions } from '../../lib/permissions'

import type { IncidentStatus, Module, TicketStatus } from '../../api/types'
import { loadStore, saveStore } from './store'
import type { Row } from './store'
import { analytics } from './analytics'
import { integrations } from './integrations'
import { paginate } from './pagination'
import { now, id } from './utils'

export { paginate }
export async function demoRequest<T>(
  url: string,
  init: RequestInit,
  version = getSessionVersion(),
): Promise<T> {
  await new Promise((resolve) => setTimeout(resolve, 180))
  if (getSessionVersion() !== version) throw new DOMException('La sesión cambió.', 'AbortError')
  if (init.signal?.aborted) throw new DOMException('Solicitud cancelada', 'AbortError')
  const [path, search] = url.split('?')
  const params = new URLSearchParams(search)
  const method = init.method || 'GET'
  const body: Row = init.body ? JSON.parse(String(init.body)) : {}
  const session = getSession()
  if (!session?.demo) throw new ApiError('Inicia una sesión de demostración.', 401)
  if (path === '/auth/me') {
    const member = loadStore()['/users'].find((row) => row.id === session.admin.id)
    return (member || session.admin) as T
  }
  if (path === '/auth/logout') return undefined as T
  const module: Module = path.startsWith('/metrics/')
    ? 'metrics'
    : path.startsWith('/users')
      ? 'staff'
      : path.startsWith('/audit-log')
        ? 'audit'
        : path.startsWith('/games-apps')
          ? 'games'
          : /^\/billing\/charges\/[^/]+\/refunds$/.test(path)
            ? 'billing_refunds'
            : (path.split('/')[1] as Module)
  if (!canAccess(session.admin, module, method !== 'GET'))
    throw new ApiError('Tu rol no tiene permisos sobre este módulo.', 403, 'FORBIDDEN')
  const store = loadStore()
  const analytical = method === 'GET' ? analytics(path, params, store) : undefined
  if (analytical !== undefined) return analytical as T
  const integrated = integrations({ path, method, params, body, store, admin: session.admin })
  if (integrated) {
    if (method !== 'GET') {
      store['/audit-log'].unshift({
        id: id(),
        actor: { name: session.admin.full_name },
        action: `${module}.${method.toLowerCase()}`,
        entity_type: module,
        entity_id: null,
        before: null,
        after: body,
        ip: '127.0.0.1',
        user_agent: 'Demostración local',
        created_at: now(),
      })
      saveStore(store)
    }
    return integrated.result as T
  }
  if (path === '/settings' && method === 'GET') return { settings: store[path] } as T
  if (path === '/legal/documents' && method === 'GET') return { documents: store[path] } as T
  const collection = Object.keys(store)
    .filter((k) => path === k || path.startsWith(`${k}/`))
    .sort((a, b) => b.length - a.length)[0]
  let result: unknown
  if (path.includes('/legal/documents/') && method === 'POST') {
    const type = path.split('/')[3]
    const doc = store['/legal/documents'].find((d) => d.doc_type === type)!
    const drafts = doc.drafts as Row[]
    const current = doc.current as Row | null
    const sem = String(body.semver).split('.').map(Number)
    const previous = String(current?.semver || '0.0')
      .split('.')
      .map(Number)
    if (
      sem[0] < previous[0] ||
      (sem[0] === previous[0] && sem[1] <= previous[1]) ||
      drafts.some((d) => d.semver === body.semver)
    )
      throw new ApiError('La versión debe ser mayor que la vigente y no estar repetida.', 409)
    result = {
      ...body,
      version_id: id(),
      doc_type: type,
      created_by_name: session.admin.full_name,
      updated_at: now(),
      status: 'draft',
    }
    drafts.push(result as Row)
    store['/legal-versions'].push(result as Row)
  } else if (path.startsWith('/legal/versions/')) {
    const version = store['/legal-versions'].find((v) => v.version_id === path.split('/')[3])
    if (!version) throw new ApiError('La versión no existe.', 404)
    const doc = store['/legal/documents'].find((d) => d.doc_type === version.doc_type)!
    doc.current = { ...version, published_at: now(), requires_reacceptance: true }
    doc.drafts = (doc.drafts as Row[]).filter((d) => d.version_id !== version.version_id)
    result = doc.current
  } else if (path.match(/^\/support\/tickets\/[^/]+\/replies$/)) {
    const ticketId = path.split('/')[3]
    if (method === 'GET')
      return paginate(
        store['/replies'].filter((r) => r.ticket_id === ticketId),
        params,
      ) as T
    if (store['/support/tickets'].find((t) => t.id === ticketId)?.status === 'closed')
      throw new ApiError('El ticket está cerrado y no admite respuestas.', 409)
    result = {
      ...body,
      id: id(),
      ticket_id: ticketId,
      author_type: 'admin',
      author_name: session.admin.full_name,
      created_at: now(),
    }
    store['/replies'].push(result as Row)
  } else if (collection) {
    const rows = store[collection]
    const key = path.slice(collection.length + 1).split('/')[0]
    const row = rows.find((r) => [r.id, r.caregiver_id, r.key].includes(key))
    if (method === 'GET') {
      if (key) {
        if (!row) throw new ApiError('No se encontró el registro.', 404)
        return row as T
      }
      let filtered = rows.filter((r) =>
        [
          'status',
          'role',
          'priority',
          'category',
          'type',
          'is_active',
          'action',
          'entity_type',
        ].every((k) => !params.has(k) || String(r[k]) === params.get(k)),
      )
      if (params.has('q')) {
        const q = params.get('q')!.toLowerCase().replace(/^#/, '')
        filtered = filtered.filter((r) => JSON.stringify(r).toLowerCase().includes(q))
      }
      if (params.has('date_from'))
        filtered = filtered.filter((r) => String(r.created_at) >= params.get('date_from')!)
      if (params.has('date_to'))
        filtered = filtered.filter((r) => String(r.created_at) <= params.get('date_to')!)
      if (collection === '/moderation/queue' && !params.has('status'))
        filtered = filtered.filter((r) => r.status === 'pending')
      if (params.has('order'))
        filtered = [...filtered].sort((a, b) => {
          const order = params.get('order')!
          const field = order.replace(/^-/, '')
          return String(a[field]).localeCompare(String(b[field])) * (order.startsWith('-') ? -1 : 1)
        })
      return paginate(filtered, params) as T
    }
    if (method === 'POST' && !key) {
      result = { ...body, id: id(), status: 'draft', updated_at: now(), created_at: now() }
      if (collection === '/users')
        Object.assign(result as Row, {
          is_active: false,
          mfa_enabled: body.require_mfa ?? body.role === 'admin',
          last_login_at: null,
        })
      if (collection === '/support/tickets')
        Object.assign(result as Row, {
          number: Math.max(...rows.map((r) => Number(r.number))) + 1,
          requester: { user_id: null, name: body.user_email, email: body.user_email, role: null },
          status: 'open',
          assigned_to: null,
          channel: 'console',
          first_response_at: null,
        })
      if (collection === '/content/items')
        Object.assign(result as Row, {
          audio_available: true,
          published_at: null,
          created_by_name: session.admin.full_name,
        })
      if (collection === '/ops/incidents')
        Object.assign(result as Row, {
          status: body.is_maintenance ? 'observing' : 'investigating',
          resolution: null,
          resolved_at: null,
        })
      rows.unshift(result as Row)
    } else {
      if (!row) throw new ApiError('No se encontró el registro.', 404)
      if (collection === '/settings' && body.version !== row.version)
        throw new ApiError(
          'El parámetro fue modificado por otra persona. Recarga y aplica de nuevo.',
          409,
          'VERSION_CONFLICT',
        )
      if (
        collection === '/support/tickets' &&
        body.status &&
        body.status !== row.status &&
        !ticketTransitions[row.status as TicketStatus].includes(body.status as TicketStatus)
      )
        throw new ApiError('Transición de estado no permitida.', 409, 'INVALID_TRANSITION')
      if (
        collection === '/ops/incidents' &&
        body.status &&
        body.status !== row.status &&
        !incidentNextStatuses(String(row.status), Boolean(row.is_maintenance)).includes(
          body.status as IncidentStatus,
        )
      )
        throw new ApiError(
          'Transición de estado no permitida para este incidente.',
          409,
          'INVALID_TRANSITION',
        )
      if (collection === '/users' && row.id === session.admin.id && body.is_active === false)
        throw new ApiError('No puedes desactivar tu propia cuenta.', 409)
      if (method === 'DELETE') {
        if (row.status === 'published')
          throw new ApiError('Retira el contenido antes de eliminarlo.', 409)
        store[collection] = rows.filter((r) => r !== row)
      } else if (method === 'POST') {
        const action = path.split('/').at(-1)
        if (action === 'publish' && !row.audio_available)
          throw new ApiError('El audio aún se está generando.', 409, 'TTS_PENDING')
        Object.assign(row, {
          status:
            action === 'publish'
              ? 'published'
              : action === 'unpublish'
                ? 'archived'
                : action === 'approve'
                  ? 'approved'
                  : 'rejected',
          decided_by_name: session.admin.full_name,
          decided_at: now(),
          updated_at: now(),
        })
      } else {
        Object.assign(row, body, { updated_at: now() })
        if (collection === '/settings') row.version = Number(row.version) + 1
        if (collection === '/support/tickets' && 'assigned_to' in body)
          row.assigned_to = body.assigned_to
            ? {
                admin_id: body.assigned_to,
                name:
                  store['/users'].find((u) => u.id === body.assigned_to)?.full_name ||
                  session.admin.full_name,
              }
            : null
      }
      result = method === 'DELETE' ? undefined : row
    }
  } else throw new ApiError('Operación no disponible en la demostración.', 404)
  store['/audit-log'].unshift({
    id: id(),
    actor: { name: session.admin.full_name },
    action: `${module}.${method.toLowerCase()}`,
    entity_type: module,
    entity_id: null,
    before: null,
    after: body,
    ip: '127.0.0.1',
    user_agent: 'Demostración local',
    created_at: now(),
  })
  saveStore(store)
  return result as T
}
