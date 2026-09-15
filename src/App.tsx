import { Component, lazy, Suspense } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './auth/AuthProvider'
import { Login } from './auth/Login'
import { Guard, HomeRedirect, Layout } from './components/Layout'
import { ErrorNotice, Loading, ToastProvider } from './components/ui'
import { queryDefaults } from './lib/queries'
const Commercial = lazy(() => import('./features/commercial/Page'))
const Operations = lazy(() => import('./features/operations/Page'))
const UsersAnalytics = lazy(() => import('./features/users-analytics/Page'))
const Features = lazy(() => import('./features/feature-usage/Page'))
const Support = lazy(() => import('./features/support/Page'))
const Content = lazy(() => import('./features/content/Page'))
const Marketplace = lazy(() => import('./features/marketplace/Page'))
const Moderation = lazy(() => import('./features/moderation/Page'))
const Staff = lazy(() => import('./features/staff/Page'))
const Settings = lazy(() => import('./features/settings/Page'))
const Legal = lazy(() => import('./features/legal/Page'))
const Audit = lazy(() => import('./features/audit/Page'))
const queryClient = new QueryClient({ defaultOptions: queryDefaults })
class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) {
    return { error }
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* No se registran datos de usuarios en consola. */
  }
  render() {
    return this.state.error ? (
      <main className="fatal-error">
        <h1>No pudimos mostrar la consola</h1>
        <ErrorNotice
          error={
            new Error('Ocurrió un error al cargar esta pantalla. Recarga para volver a intentarlo.')
          }
        />
        <button className="btn btn-primary" onClick={() => window.location.reload()}>
          Recargar aplicación
        </button>
      </main>
    ) : (
      this.props.children
    )
  }
}
export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ToastProvider>
            <BrowserRouter>
              <Suspense fallback={<Loading />}>
                <Routes>
                  <Route path="/login" element={<Login />} />
                  <Route element={<Layout />}>
                    <Route index element={<HomeRedirect />} />
                    <Route
                      path="comercial"
                      element={
                        <Guard module="metrics">
                          <Commercial />
                        </Guard>
                      }
                    />
                    <Route
                      path="operacion"
                      element={
                        <Guard module="ops">
                          <Operations />
                        </Guard>
                      }
                    />
                    <Route
                      path="usuarios"
                      element={
                        <Guard module="metrics">
                          <UsersAnalytics />
                        </Guard>
                      }
                    />
                    <Route
                      path="funcionalidades"
                      element={
                        <Guard module="metrics">
                          <Features />
                        </Guard>
                      }
                    />
                    <Route
                      path="soporte"
                      element={
                        <Guard module="support">
                          <Support />
                        </Guard>
                      }
                    />
                    <Route
                      path="contenido"
                      element={
                        <Guard module="content">
                          <Content />
                        </Guard>
                      }
                    />
                    <Route
                      path="marketplace"
                      element={
                        <Guard module="marketplace">
                          <Marketplace />
                        </Guard>
                      }
                    />
                    <Route
                      path="moderacion"
                      element={
                        <Guard module="moderation">
                          <Moderation />
                        </Guard>
                      }
                    />
                    <Route
                      path="equipo"
                      element={
                        <Guard module="staff">
                          <Staff />
                        </Guard>
                      }
                    />
                    <Route
                      path="configuracion"
                      element={
                        <Guard module="settings">
                          <Settings />
                        </Guard>
                      }
                    />
                    <Route
                      path="legales"
                      element={
                        <Guard module="legal">
                          <Legal />
                        </Guard>
                      }
                    />
                    <Route
                      path="auditoria"
                      element={
                        <Guard module="audit">
                          <Audit />
                        </Guard>
                      }
                    />
                    <Route
                      path="*"
                      element={
                        <div className="empty">
                          <h1>Página no encontrada</h1>
                          <p>La dirección no corresponde a un módulo de la consola.</p>
                          <Link className="btn btn-primary" to="/">
                            Volver al inicio
                          </Link>
                        </div>
                      }
                    />
                  </Route>
                </Routes>
              </Suspense>
            </BrowserRouter>
          </ToastProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  )
}
