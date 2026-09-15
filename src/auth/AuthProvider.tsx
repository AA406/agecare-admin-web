import { createContext, useContext, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import { DEMO_ENABLED } from '../api/config'
import {
  getSession,
  getSessionVersion,
  setSession,
  updateSession as mergeSession,
  SESSION_EVENT,
} from '../api/session'
import type { Admin, AdminRole, Session } from '../api/types'
import { canAccess } from '../lib/permissions'
import { createDemoSession } from '../mocks/session'

interface AuthContextValue {
  session: Session | null
  loading: boolean
  login: (email: string, password: string, otp?: string) => Promise<void>
  logout: () => Promise<void>
  startDemo: (role: AdminRole) => void
  can: (module: Parameters<typeof canAccess>[1], write?: boolean) => boolean
}
const AuthContext = createContext<AuthContextValue | null>(null)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, displaySession] = useState(getSession)
  const [loading, setLoading] = useState(Boolean(getSession()))
  const operation = useRef(0)
  const signingIn = useRef(false)
  const client = useQueryClient()
  useEffect(() => {
    const sync = () => {
      const current = getSession()
      if (!signingIn.current || !current) displaySession(current)
      if (!current) client.clear()
    }
    window.addEventListener(SESSION_EVENT, sync)
    const current = getSession()
    const version = getSessionVersion()
    const task = ++operation.current
    const controller = new AbortController()
    if (current) {
      void api
        .get<Admin>('/auth/me', controller.signal)
        .then((admin) => {
          const fresh = getSession()
          if (task === operation.current && fresh && !controller.signal.aborted)
            mergeSession({ ...fresh, admin }, version)
        })
        .catch(() => {
          if (
            task === operation.current &&
            getSessionVersion() === version &&
            !controller.signal.aborted
          )
            setSession(null)
        })
        .finally(() => {
          if (task === operation.current) setLoading(false)
        })
    } else setLoading(false)
    return () => {
      operation.current++
      controller.abort()
      window.removeEventListener(SESSION_EVENT, sync)
    }
  }, [client])

  async function login(email: string, password: string, otp?: string) {
    const task = ++operation.current
    signingIn.current = true
    setSession(null)
    client.clear()
    let version = getSessionVersion()
    try {
      const result = await api.post<Session>('/auth/login', {
        email,
        password,
        ...(otp ? { otp_code: otp } : {}),
      })
      if (task !== operation.current) return
      setSession(result)
      version = getSessionVersion()
      const admin = await api.get<Admin>('/auth/me')
      const current = getSession()
      if (task === operation.current && current && mergeSession({ ...current, admin }, version)) {
        signingIn.current = false
        displaySession(getSession())
      }
    } catch (error) {
      if (task !== operation.current) return
      if (getSessionVersion() === version) setSession(null)
      throw error
    } finally {
      if (task === operation.current) {
        signingIn.current = false
        setLoading(false)
      }
    }
  }

  async function logout() {
    operation.current++
    signingIn.current = false
    const current = getSession()
    // Capture the outgoing token before clearing local access immediately.
    const revocation =
      current && !current.demo
        ? api.post('/auth/logout', { refresh_token: current.refresh_token })
        : Promise.resolve()
    setSession(null)
    setLoading(false)
    client.clear()
    await revocation
  }

  function startDemo(role: AdminRole) {
    if (!DEMO_ENABLED) return
    operation.current++
    signingIn.current = false
    client.clear()
    setSession(createDemoSession(role))
    setLoading(false)
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        loading,
        login,
        logout,
        startDemo,
        can: (module, write = false) => canAccess(session?.admin, module, write),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('AuthProvider es obligatorio.')
  return auth
}
