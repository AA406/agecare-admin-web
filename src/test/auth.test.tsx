import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { AuthProvider, useAuth } from '../auth/AuthProvider'
import { Login, SESSION_EXPIRED_MESSAGE } from '../auth/Login'
import { getSession, setSession } from '../api/client'
import { expireSession } from '../api/session'

const admin = {
  id: 'audit-user',
  full_name: 'Audit Example',
  email: 'audit@example.com',
  role: 'admin' as const,
  mfa_enabled: true,
}
const initialSession = { access_token: 'old-access', refresh_token: 'old-refresh', admin }
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
let auth: ReturnType<typeof useAuth>
function Harness() {
  auth = useAuth()
  return null
}
function mount() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Harness />
      </AuthProvider>
    </QueryClientProvider>,
  )
}
beforeEach(() => setSession(null))
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  setSession(null)
})

it('retains rotated tokens when the initial profile request requires refresh', async () => {
  let profileCalls = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/auth/login')) return json(initialSession)
      if (url.endsWith('/auth/refresh'))
        return json({ access_token: 'new-access', refresh_token: 'new-refresh' })
      if (url.endsWith('/auth/me')) return ++profileCalls === 1 ? json({}, 401) : json(admin)
      throw new Error(`Unexpected request: ${url}`)
    }),
  )
  mount()
  await act(async () => {
    await auth.login('audit@example.com', 'test-only-password')
  })
  expect(profileCalls).toBe(2)
  expect(getSession()?.refresh_token).toBe('new-refresh')
})

it('keeps the session closed when an earlier login profile response arrives after logout', async () => {
  let releaseProfile!: () => void
  const profileResponse = new Promise<Response>((resolve) => {
    releaseProfile = () => resolve(json(admin))
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/auth/login')) return json(initialSession)
      if (url.endsWith('/auth/me')) return profileResponse
      if (url.endsWith('/auth/logout')) return new Response(null, { status: 204 })
      throw new Error(`Unexpected request: ${url}`)
    }),
  )
  mount()
  let login!: Promise<void>
  await act(async () => {
    login = auth.login('audit@example.com', 'test-only-password')
  })
  await waitFor(() => expect(getSession()?.admin.id).toBe('audit-user'))
  await act(async () => {
    await auth.logout()
  })
  expect(getSession()).toBeNull()
  await act(async () => {
    releaseProfile()
    await login
  })
  expect(getSession()).toBeNull()
})

it('clears local access immediately without waiting for remote logout', async () => {
  let releaseLogout!: () => void
  const pendingLogout = new Promise<Response>((resolve) => {
    releaseLogout = () => resolve(new Response(null, { status: 204 }))
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.endsWith('/auth/login')) return json(initialSession)
      if (url.endsWith('/auth/me')) return json(admin)
      return pendingLogout
    }),
  )
  mount()
  await act(async () => {
    await auth.login('audit@example.com', 'test-only-password')
  })
  let logout!: Promise<void>
  await act(async () => {
    logout = auth.logout()
  })
  expect(getSession()).toBeNull()
  expect(auth.session).toBeNull()
  await act(async () => {
    releaseLogout()
    await logout
  })
})

function mountLogin() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <MemoryRouter initialEntries={['/login']}>
          <Login />
        </MemoryRouter>
      </AuthProvider>
    </QueryClientProvider>,
  )
}

it('explains an expired session on the login screen only once (CP-SES-04)', () => {
  setSession(initialSession)
  expireSession()
  mountLogin()
  expect(screen.getByRole('alert')).toHaveTextContent(SESSION_EXPIRED_MESSAGE)
  cleanup()
  mountLogin()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('does not show the expiry notice after a voluntary logout', () => {
  setSession(initialSession)
  setSession(null)
  mountLogin()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('does not overwrite a new demo identity with an earlier login response', async () => {
  let release!: () => void
  const response = new Promise<Response>((resolve) => {
    release = () => resolve(json(initialSession))
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(() => response),
  )
  mount()
  let login!: Promise<void>
  await act(async () => {
    login = auth.login('audit@example.com', 'test-only-password')
  })
  act(() => auth.startDemo('support'))
  await act(async () => {
    release()
    await login
  })
  expect(getSession()?.demo).toBe(true)
  expect(auth.session?.admin.role).toBe('support')
})
