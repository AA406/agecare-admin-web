import { Component, lazy, Suspense } from 'react'
import type { ComponentType, ErrorInfo, LazyExoticComponent, ReactNode } from 'react'
import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './auth/AuthProvider'
import { Login } from './auth/Login'
import {
  Guard,
  HomeRedirect,
  Layout,
  navItems,
  NO_ACCESS_PATH,
  NoAccess,
} from './components/Layout'
import { ErrorNotice, Loading, ToastProvider } from './components/ui'
import { queryDefaults } from './lib/queries'
// Cada ruta del menú (`navigation` en Layout) debe tener aquí su página; el módulo de permiso se toma del menú.
const pages: Record<string, LazyExoticComponent<ComponentType>> = {
  '/comercial': lazy(() => import('./features/commercial/Page')),
  '/operacion': lazy(() => import('./features/operations/Page')),
  '/usuarios': lazy(() => import('./features/users-analytics/Page')),
  '/funcionalidades': lazy(() => import('./features/feature-usage/Page')),
  '/soporte': lazy(() => import('./features/support/Page')),
  '/contenido': lazy(() => import('./features/content/Page')),
  '/marketplace': lazy(() => import('./features/marketplace/Page')),
  '/moderacion': lazy(() => import('./features/moderation/Page')),
  '/juegos': lazy(() => import('./features/games/Page')),
  '/pagos': lazy(() => import('./features/billing/Page')),
  '/equipo': lazy(() => import('./features/staff/Page')),
  '/configuracion': lazy(() => import('./features/settings/Page')),
  '/legales': lazy(() => import('./features/legal/Page')),
  '/auditoria': lazy(() => import('./features/audit/Page')),
}
const moduleRoutes = navItems.map((item) => {
  const Page = pages[item.path]
  if (!Page) throw new Error(`Falta la página de la ruta ${item.path}.`)
  return (
    <Route
      key={item.path}
      path={item.path.slice(1)}
      element={
        <Guard module={item.module}>
          <Page />
        </Guard>
      }
    />
  )
})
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
                    {moduleRoutes}
                    <Route
                      path={NO_ACCESS_PATH.slice(1)}
                      element={
                        <NoAccess message="Tu cuenta no tiene módulos habilitados. Solicita acceso al equipo administrador." />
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
