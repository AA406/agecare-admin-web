import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck } from 'lucide-react'
import { useAuth } from './AuthProvider'
import { Brand, ErrorNotice, Loading } from '../components/ui'
import { ApiError, DEMO_ENABLED } from '../api/client'
import { clearSessionExpired, isSessionExpired } from '../api/session'
import { adminRoles } from '../lib/format'
import type { AdminRole } from '../api/types'
export const SESSION_EXPIRED_MESSAGE = 'Tu sesión expiró. Vuelve a iniciar sesión para continuar.'
export function Login() {
  const auth = useAuth()
  const [error, setError] = useState<unknown>(() =>
    isSessionExpired() ? new Error(SESSION_EXPIRED_MESSAGE) : null,
  )
  // El aviso de expiración se muestra una sola vez.
  useEffect(() => clearSessionExpired(), [])
  const [pending, setPending] = useState(false)
  const [show, setShow] = useState(false)
  const [mfa, setMfa] = useState(false)
  const [role, setRole] = useState<AdminRole>('admin')
  if (auth.loading) return <Loading />
  if (auth.session) return <Navigate to="/" replace />
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setPending(true)
    setError(null)
    try {
      await auth.login(
        String(data.get('email')),
        String(data.get('password')),
        String(data.get('otp') || ''),
      )
    } catch (e) {
      setError(e)
      if (e instanceof ApiError && /OTP|MFA/.test(e.code)) setMfa(true)
    } finally {
      setPending(false)
    }
  }
  return (
    <main className="login">
      <section className="login-story">
        <Brand light />
        <div className="login-message">
          <div className="care-illustration" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="care-center">AgeCare</div>
            <div className="care-person person-one">Familia</div>
            <div className="care-person person-two">Cuidadora</div>
            <div className="care-person person-three">Persona mayor</div>
          </div>
        </div>
        <span className="login-footer">Wellq Co · Tecnología que acompaña</span>
      </section>
      <section className="login-panel">
        <div className="login-form">
          <div className="login-lock">
            <LockKeyhole size={25} />
          </div>
          <span className="eyebrow">CONSOLA DE ADMINISTRACIÓN</span>
          <h1>Te damos la bienvenida</h1>
          <p>Ingresa con tu cuenta de equipo para continuar.</p>
          {error != null && <ErrorNotice error={error} />}
          <form
            onSubmit={(e) => {
              void submit(e)
            }}
          >
            <fieldset disabled={pending} className="form-fields">
              <div className="field">
                <label htmlFor="email">Correo de trabajo</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="nombre@wellq.co.uk"
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="password">Contraseña</label>
                <div className="password-input">
                  <input
                    id="password"
                    name="password"
                    type={show ? 'text' : 'password'}
                    autoComplete="current-password"
                    minLength={8}
                    maxLength={128}
                    placeholder="Ingresa tu contraseña"
                    required
                  />
                  <button
                    type="button"
                    aria-label={show ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    onClick={() => setShow(!show)}
                  >
                    {show ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>
              {mfa && (
                <div className="field">
                  <label htmlFor="otp">Código de verificación</label>
                  <input
                    id="otp"
                    name="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    placeholder="6 dígitos"
                    required
                    autoFocus
                  />
                  <small>Ingresa el código de tu aplicación de autenticación.</small>
                </div>
              )}
              <button className="btn btn-primary login-submit" disabled={pending}>
                {pending ? 'Ingresando…' : 'Iniciar sesión'}
                <ArrowRight size={18} />
              </button>
            </fieldset>
          </form>
          <div className="login-security">
            <ShieldCheck size={15} />
            Acceso exclusivo para personal autorizado
          </div>
          {DEMO_ENABLED && (
            <div className="demo-entry">
              <div>
                <strong>Explora la consola</strong>
                <p>Datos de ejemplo, sin conexión con la API.</p>
              </div>
              <label className="sr-only" htmlFor="demo-role">
                Rol de demostración
              </label>
              <select
                id="demo-role"
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
              >
                {adminRoles.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                className="btn"
                disabled={pending}
                onClick={() => auth.startDemo(role)}
              >
                Entrar a la demostración
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>
        <div className="login-panel-footer">AgeCare · Administración v1.0</div>
      </section>
    </main>
  )
}
