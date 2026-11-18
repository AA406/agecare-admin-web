import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, getSession, queryString, revokeSession, setSession } from '../api/client'
import { isSessionExpired } from '../api/session'
import type { Session } from '../api/types'
const session: Session = {
  access_token: 'old-access',
  refresh_token: 'old-refresh',
  admin: {
    id: '1',
    full_name: 'Test Admin',
    email: 'test@example.com',
    role: 'admin',
    mfa_enabled: false,
  },
}
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })
beforeEach(() => {
  sessionStorage.clear()
  setSession(null)
})
afterEach(() => {
  vi.unstubAllGlobals()
  setSession(null)
})
describe('Mensajes de error de los módulos integrados', () => {
  it('muestra el mensaje de FastAPI cuando el servicio responde {"detail": "…"}', async () => {
    setSession(session)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({ detail: 'Ya existe un elemento con este slug.' }, 400)),
    )
    await expect(api.post('/games-apps/', {})).rejects.toMatchObject({
      message: 'Ya existe un elemento con este slug.',
      status: 400,
    })
  })
  it('ignora un detail que no es texto (lista de validaciones) y usa el mensaje genérico', async () => {
    setSession(session)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => json({ detail: [{ msg: 'x' }] }, 422)),
    )
    await expect(api.post('/games-apps/', {})).rejects.toMatchObject({
      message: 'No se pudo completar la solicitud (422).',
    })
  })
})
describe('Contrato HTTP · PB-08 y PB-09', () => {
  it('no reenvía una solicitud antigua usando la cuenta nueva tras un 401 tardío', async () => {
    setSession(session)
    let resolve!: (response: Response) => void
    const fetcher = vi.fn(
      () =>
        new Promise<Response>((done) => {
          resolve = done
        }),
    )
    vi.stubGlobal('fetch', fetcher)
    const pending = api.get('/users')
    const assertion = expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    setSession({ ...session, access_token: 'other', admin: { ...session.admin, id: 'other-user' } })
    resolve(json({}, 401))
    await assertion
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(getSession()?.admin.id).toBe('other-user')
  })
  it('un refresh antiguo rechazado no elimina una sesión nueva', async () => {
    setSession(session)
    let release!: (response: Response) => void
    let started!: () => void
    const refreshing = new Promise<void>((resolve) => {
      started = resolve
    })
    vi.stubGlobal(
      'fetch',
      vi.fn((url: string) => {
        if (url.endsWith('/auth/refresh')) {
          started()
          return new Promise<Response>((resolve) => {
            release = resolve
          })
        }
        return Promise.resolve(json({}, 401))
      }),
    )
    const pending = api.get('/users')
    const assertion = expect(pending).rejects.toMatchObject({ name: 'AbortError' })
    await refreshing
    setSession({
      ...session,
      access_token: 'new-account',
      admin: { ...session.admin, id: 'new-user' },
    })
    release(json({}, 401))
    await assertion
    expect(getSession()?.admin.id).toBe('new-user')
  })
  it('envía JSON y autorización en una actualización y acepta 204', async () => {
    setSession(session)
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetcher)
    await expect(
      api.patch('/users/123', { full_name: 'Nombre actualizado' }),
    ).resolves.toBeUndefined()
    const [url, init] = fetcher.mock.calls[0]
    expect(url).toBe('/api/v1/admin/users/123')
    expect(init.method).toBe('PATCH')
    expect(init.headers.get('Authorization')).toBe('Bearer old-access')
    expect(JSON.parse(init.body)).toEqual({ full_name: 'Nombre actualizado' })
  })
  it('renueva una sola vez ante respuestas 401 simultáneas', async () => {
    setSession(session)
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
      if (url.endsWith('/auth/refresh')) {
        await new Promise((resolve) => setTimeout(resolve, 20))
        return json({ access_token: 'new-access', refresh_token: 'new-refresh' })
      }
      return (init.headers as Headers).get('Authorization') === 'Bearer new-access'
        ? json({ ok: true })
        : json({ error: { message: 'Sesión expirada' } }, 401)
    })
    vi.stubGlobal('fetch', fetcher)
    const results = await Promise.all([
      api.get('/metrics/commercial/summary'),
      api.get('/metrics/commercial/plans'),
    ])
    expect(results).toEqual([{ ok: true }, { ok: true }])
    expect(fetcher.mock.calls.filter(([url]) => url.endsWith('/auth/refresh'))).toHaveLength(1)
    expect(getSession()?.refresh_token).toBe('new-refresh')
  })
  it('renueva también al recuperar auth/me tras recargar la página', async () => {
    setSession(session)
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(json({}, 401))
      .mockResolvedValueOnce(json({ access_token: 'new', refresh_token: 'fresh' }))
      .mockResolvedValueOnce(json(session.admin))
    vi.stubGlobal('fetch', fetcher)
    expect(await api.get('/auth/me')).toEqual(session.admin)
  })
  it('cierra la sesión cuando la renovación es revocada', async () => {
    setSession(session)
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          json({ error: { message: 'La sesión fue revocada.', code: 'INVALID_REFRESH' } }, 401),
        ),
    )
    await expect(api.get('/users')).rejects.toMatchObject({ status: 401 })
    expect(getSession()).toBeNull()
    expect(isSessionExpired()).toBe(true)
  })
  it('un cierre de sesión voluntario no se informa como sesión expirada', () => {
    setSession(session)
    setSession(null)
    expect(isSessionExpired()).toBe(false)
  })
  it('conserva la sesión si la renovación falla por red', async () => {
    setSession(session)
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValueOnce(json({}, 401))
        .mockRejectedValueOnce(new TypeError('Failed to fetch')),
    )
    await expect(api.get('/users')).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
    expect(getSession()).not.toBeNull()
  })
  it('un rechazo 403 mantiene la sesión y muestra el error sin renovar', async () => {
    setSession(session)
    const fetcher = vi.fn().mockResolvedValue(
      json(
        {
          error: { code: 'FORBIDDEN', message: 'Tu rol no tiene permisos.', request_id: 'req-1' },
        },
        403,
      ),
    )
    vi.stubGlobal('fetch', fetcher)
    await expect(api.get('/users')).rejects.toMatchObject({ code: 'FORBIDDEN', requestId: 'req-1' })
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(getSession()).not.toBeNull()
    expect(isSessionExpired()).toBe(false)
  })
  it('expone los errores por campo y conserva el conflicto de versión', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        json(
          {
            error: {
              message: 'Versión modificada',
              code: 'VERSION_CONFLICT',
              details: [{ field: 'version', issue: 'Recarga el parámetro' }],
            },
          },
          409,
        ),
      ),
    )
    await expect(api.put('/settings/key', { version: 1, value: true })).rejects.toMatchObject({
      status: 409,
      code: 'VERSION_CONFLICT',
      details: [{ field: 'version', issue: 'Recarga el parámetro' }],
    })
  })
  it('informa los fallos de red sin activar datos de demostración', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
    await expect(api.get('/users')).rejects.toBeInstanceOf(ApiError)
    expect(getSession()?.demo).not.toBe(true)
  })
  it('aplica el timeout aunque el llamador aporte su propio signal', async () => {
    setSession(session)
    const fetcher = vi.fn().mockResolvedValue(json({ ok: true }))
    vi.stubGlobal('fetch', fetcher)
    const timeout = vi.spyOn(AbortSignal, 'timeout')
    const caller = new AbortController()
    await api.get('/users', caller.signal)
    expect(timeout).toHaveBeenCalledWith(20000)
    const sent: AbortSignal = fetcher.mock.calls[0][1].signal
    expect(sent.aborted).toBe(false)
    caller.abort()
    expect(sent.aborted).toBe(true)
    timeout.mockRestore()
  })
  it('un cuerpo que no es JSON se informa como respuesta inválida, no como falla de red', async () => {
    setSession(session)
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 200 })))
    await expect(api.get('/users')).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
  })
  it('no oculta errores de programación como falta de conexión', async () => {
    setSession(session)
    const broken = {
      status: 200,
      ok: true,
      json: () => {
        throw new TypeError('bug interno')
      },
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(broken))
    await expect(api.get('/users')).rejects.toMatchObject({ message: 'bug interno' })
  })
  it('codifica filtros y preserva false y cero', () =>
    expect(
      queryString({ q: 'Ana & José', page: 0, is_active: false, missing: undefined, empty: '' }),
    ).toBe('?q=Ana+%26+Jos%C3%A9&page=0&is_active=false'))
})
describe('Cierre de sesión con el token de acceso vencido · OBS-08', () => {
  it('renueva una vez y revoca con los tokens nuevos', async () => {
    const calls: { url: string; auth: string | null; body: unknown }[] = []
    const fetcher = vi.fn(async (url: string, init: RequestInit) => {
      const headers = new Headers(init.headers)
      calls.push({ url, auth: headers.get('Authorization'), body: JSON.parse(String(init.body)) })
      if (url.endsWith('/auth/refresh'))
        return json({ access_token: 'new-access', refresh_token: 'new-refresh' })
      if (headers.get('Authorization') === 'Bearer old-access')
        return json({ error: { code: 'UNAUTHORIZED', message: 'Tu sesión expiró.' } }, 401)
      return new Response(null, { status: 204 })
    })
    vi.stubGlobal('fetch', fetcher)
    await revokeSession(session)
    expect(calls.map((c) => [c.url.split('/admin')[1], c.auth, c.body])).toEqual([
      ['/auth/logout', 'Bearer old-access', { refresh_token: 'old-refresh' }],
      ['/auth/refresh', null, { refresh_token: 'old-refresh' }],
      ['/auth/logout', 'Bearer new-access', { refresh_token: 'new-refresh' }],
    ])
  })
  it('no falla si la renovación también se rechaza: ya no hay sesión que revocar', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        json({ error: { code: 'UNAUTHORIZED', message: 'Tu sesión expiró.' } }, 401),
      ),
    )
    await expect(revokeSession(session)).resolves.toBeUndefined()
  })
  it('revoca directamente cuando el token de acceso sigue vigente', async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetcher)
    await revokeSession(session)
    expect(fetcher).toHaveBeenCalledTimes(1)
  })
})
