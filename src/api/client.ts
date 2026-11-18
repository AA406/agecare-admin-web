import type { Session } from './types'
import { API_BASE, DEMO_ENABLED } from './config'
import { ApiError, parseError } from './errors'
import { expireSession, getSession, getSessionVersion, updateSession } from './session'
export { API_BASE, DEMO_ENABLED } from './config'
export { ApiError, parseError } from './errors'
export { getSession, setSession } from './session'

export function queryString(params: Record<string, string | number | boolean | undefined | null>) {
  const q = new URLSearchParams()
  Object.entries(params).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== '') q.set(key, String(val))
  })
  return q.size ? '?' + q : ''
}

const REQUEST_TIMEOUT_MS = 20000
const superseded = () => new DOMException('La sesión cambió. Solicitud descartada.', 'AbortError')
// El timeout se aplica también cuando el llamador (p. ej. React Query) aporta su propio signal.
const withTimeout = (signal?: AbortSignal | null) => {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  return signal ? AbortSignal.any([signal, timeout]) : timeout
}
const isAbort = (error: unknown) => (error as { name?: unknown } | null)?.name === 'AbortError'
let refreshFlight: { version: number; promise: Promise<void> } | null = null

// Solo un fallo de fetch (red caída, DNS, CORS, timeout) se presenta como falta de conexión.
async function send(url: string, init: RequestInit) {
  try {
    return await fetch(url, init)
  } catch (error) {
    if (isAbort(error)) throw error
    throw new ApiError(
      'No pudimos conectar con el servicio. Comprueba que la API esté disponible y vuelve a intentarlo.',
    )
  }
}

async function refreshSession(session: Session, version: number) {
  try {
    const response = await send(API_BASE + '/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
      signal: withTimeout(),
    })
    if (getSessionVersion() !== version) throw superseded()
    if (!response.ok) throw await parseError(response)
    const tokens = (await response.json()) as Pick<Session, 'access_token' | 'refresh_token'>
    const current = getSession()
    if (
      !current ||
      current.refresh_token !== session.refresh_token ||
      !updateSession({ ...current, ...tokens }, version)
    )
      throw superseded()
  } catch (error) {
    if (
      getSessionVersion() === version &&
      error instanceof ApiError &&
      [401, 403].includes(error.status)
    )
      expireSession()
    throw error
  }
}

// OBS-08: el servicio exige un token de acceso vigente para revocar la sesión y ese token dura pocos
// minutos. Si ya venció, se renueva una vez con el token de renovación y se revoca con los tokens
// nuevos. Si la renovación también se rechaza, la sesión ya no es utilizable en el servidor y no
// queda nada que revocar.
export async function revokeSession(session: Session) {
  const logout = (tokens: Pick<Session, 'access_token' | 'refresh_token'>) =>
    send(API_BASE + '/auth/logout', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + tokens.access_token,
      },
      body: JSON.stringify({ refresh_token: tokens.refresh_token }),
      signal: withTimeout(),
    })
  let response = await logout(session)
  if (response.status === 401) {
    const refreshed = await send(API_BASE + '/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
      signal: withTimeout(),
    })
    if (refreshed.status === 401) return
    if (!refreshed.ok) throw await parseError(refreshed)
    response = await logout(
      (await refreshed.json()) as Pick<Session, 'access_token' | 'refresh_token'>,
    )
  }
  if (!response.ok) throw await parseError(response)
}

export async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const session = getSession()
  const version = getSessionVersion()
  const assertCurrent = () => {
    if (path !== '/auth/logout' && getSessionVersion() !== version) throw superseded()
  }
  try {
    if (DEMO_ENABLED && session?.demo) {
      const { demoRequest } = await import('../mocks/demo')
      assertCurrent()
      const result = await demoRequest<T>(path, init, version)
      assertCurrent()
      return result
    }
    const headers = new Headers(init.headers)
    if (init.body) headers.set('Content-Type', 'application/json')
    if (session) headers.set('Authorization', 'Bearer ' + session.access_token)
    const response = await send(API_BASE + path, {
      ...init,
      headers,
      signal: withTimeout(init.signal),
    })
    assertCurrent()
    if (
      response.status === 401 &&
      session &&
      retry &&
      !['/auth/login', '/auth/refresh', '/auth/logout'].includes(path)
    ) {
      if (getSession()?.access_token !== session.access_token) return request<T>(path, init, false)
      if (!refreshFlight || refreshFlight.version !== version) {
        const promise = refreshSession(session, version).finally(() => {
          if (refreshFlight?.promise === promise) refreshFlight = null
        })
        refreshFlight = { version, promise }
      }
      await refreshFlight.promise
      assertCurrent()
      return request<T>(path, init, false)
    }
    if (!response.ok) {
      const error = await parseError(response)
      assertCurrent()
      if (
        response.status === 401 &&
        session &&
        getSessionVersion() === version &&
        !path.startsWith('/auth/login')
      )
        expireSession()
      throw error
    }
    if (response.status === 204) return undefined as T
    const result = (await response.json()) as T
    assertCurrent()
    return result
  } catch (error) {
    if (error instanceof ApiError || isAbort(error)) throw error
    if (error instanceof SyntaxError)
      throw new ApiError(
        'El servicio devolvió una respuesta que no pudimos interpretar.',
        0,
        'INVALID_RESPONSE',
      )
    throw error
  }
}
export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, { signal }),
  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: 'POST',
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    }),
  patch: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PATCH', body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    request<T>(path, { method: 'PUT', body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
}
