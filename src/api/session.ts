import type { Session } from './types'
import { DEMO_ENABLED } from './config'

const SESSION_KEY = 'agecare.session.v1'
export const SESSION_EVENT = 'agecare-session'
let version = 0

export function getSession(): Session | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || 'null') as Session | null
    return s?.access_token && s?.refresh_token && s?.admin?.id && (!s.demo || DEMO_ENABLED)
      ? s
      : null
  } catch {
    return null
  }
}

export const getSessionVersion = () => version

function writeSession(session: Session | null) {
  if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
  else sessionStorage.removeItem(SESSION_KEY)
  window.dispatchEvent(new Event(SESSION_EVENT))
}

let expired = false

// A new identity or logout invalidates requests started by the previous session.
export function setSession(session: Session | null) {
  version++
  expired = false
  writeSession(session)
}

// The service rejected the session (not a user logout): the login screen explains it once.
export function expireSession() {
  setSession(null)
  expired = true
}
export const isSessionExpired = () => expired
export function clearSessionExpired() {
  expired = false
}

// Updating tokens/profile preserves the identity while rejecting stale responses.
export function updateSession(session: Session, expectedVersion: number) {
  if (version !== expectedVersion || getSession()?.admin.id !== session.admin.id) return false
  writeSession(session)
  return true
}
