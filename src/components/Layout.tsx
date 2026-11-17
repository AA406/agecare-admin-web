import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom'
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  BookOpen,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  CreditCard,
  FileCheck2,
  Gamepad2,
  Headphones,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Settings2,
  ShieldCheck,
  ShoppingBag,
  Users,
  UsersRound,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Module } from '../api/types'
import { useAuth } from '../auth/AuthProvider'
import { Badge, Brand, Loading, Modal, useToast } from './ui'
import { useRefresh } from '../lib/queries'
import { dateTime, initials, label } from '../lib/format'
import { DEMO_DATE } from '../mocks/demo/constants'

export const navigation: {
  title: string
  items: { path: string; name: string; icon: LucideIcon; module: Module }[]
}[] = [
  {
    title: 'VISIÓN GENERAL',
    items: [
      { path: '/comercial', name: 'Uso comercial', icon: LayoutDashboard, module: 'metrics' },
      { path: '/operacion', name: 'Estado operativo', icon: Activity, module: 'ops' },
      { path: '/usuarios', name: 'Usuarios y soporte', icon: UsersRound, module: 'metrics' },
      {
        path: '/funcionalidades',
        name: 'Uso por funcionalidad',
        icon: BarChart3,
        module: 'metrics',
      },
    ],
  },
  {
    title: 'OPERACIÓN',
    items: [
      { path: '/soporte', name: 'Tickets de soporte', icon: Headphones, module: 'support' },
      { path: '/contenido', name: 'Contenido', icon: BookOpen, module: 'content' },
      { path: '/marketplace', name: 'Marketplace', icon: ShoppingBag, module: 'marketplace' },
      { path: '/moderacion', name: 'Moderación', icon: ShieldCheck, module: 'moderation' },
      { path: '/juegos', name: 'Juegos y apps', icon: Gamepad2, module: 'games' },
      { path: '/pagos', name: 'Pagos y suscripciones', icon: CreditCard, module: 'billing' },
    ],
  },
  {
    title: 'SISTEMA',
    items: [
      { path: '/equipo', name: 'Equipo y accesos', icon: Users, module: 'staff' },
      { path: '/configuracion', name: 'Configuración', icon: Settings2, module: 'settings' },
      { path: '/legales', name: 'Legales y privacidad', icon: FileCheck2, module: 'legal' },
      { path: '/auditoria', name: 'Auditoría', icon: ClipboardList, module: 'audit' },
    ],
  },
]
export const navItems = navigation.flatMap((g) => g.items)
export const NO_ACCESS_PATH = '/sin-acceso'
export function HomeRedirect() {
  const { can } = useAuth()
  return <Navigate replace to={navItems.find((item) => can(item.module))?.path || NO_ACCESS_PATH} />
}
export function NoAccess({
  message = 'Tu rol no tiene permisos para consultar este módulo.',
  children,
}: {
  message?: string
  children?: React.ReactNode
}) {
  return (
    <div className="empty">
      <ShieldCheck size={36} />
      <h1>Acceso restringido</h1>
      <p>{message}</p>
      {children}
    </div>
  )
}
export function Guard({ module, children }: { module: Module; children: React.ReactNode }) {
  const { can } = useAuth()
  return can(module) ? (
    children
  ) : (
    <NoAccess>
      <NavLink to="/" className="btn">
        Volver al inicio
      </NavLink>
    </NoAccess>
  )
}
export function Layout() {
  const { session, loading, logout, can } = useAuth()
  const [menu, setMenu] = useState(false)
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 760px)').matches)
  const [profile, setProfile] = useState(false)
  const [help, setHelp] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const refresh = useRefresh()
  const location = useLocation()
  const toast = useToast()
  useEffect(() => {
    const media = window.matchMedia('(max-width: 760px)')
    const update = () => setMobile(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    setMenu(false)
    document.querySelector<HTMLElement>('#main-content')?.focus()
    const item = navItems.find((i) => i.path === location.pathname)
    document.title = `${item?.name || 'Administración'} · AgeCare`
  }, [location.pathname])
  useEffect(() => {
    if (!menu) return
    document.querySelector<HTMLButtonElement>('.mobile-close')?.focus()
    const close = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenu(false)
    }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [menu])
  if (loading) return <Loading text="Verificando sesión…" />
  if (!session) return <Navigate to="/login" replace />
  const current = navItems.find((i) => i.path === location.pathname)
  const group = navigation.find((g) => g.items.some((i) => i.path === location.pathname))?.title
  async function endSession() {
    try {
      await logout()
    } catch {
      toast('Sesión local cerrada. El servicio no confirmó la revocación remota.')
    }
  }
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Saltar al contenido
      </a>
      {menu && (
        <button
          className="sidebar-overlay"
          aria-label="Cerrar menú"
          onClick={() => setMenu(false)}
        />
      )}
      <aside
        id="sidebar"
        className={`sidebar ${menu ? 'sidebar-open' : ''}`}
        inert={mobile && !menu}
      >
        <div className="sidebar-brand">
          <Brand light />
          <span>Consola de administración</span>
          <button
            className="icon-btn mobile-close"
            aria-label="Cerrar navegación"
            onClick={() => setMenu(false)}
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-label">
          <div className="workspace-mark">W</div>
          <div>
            <strong>Wellq Co</strong>
            <small>Espacio de trabajo</small>
          </div>
          <ChevronRight size={14} />
        </div>
        <nav aria-label="Navegación principal">
          {navigation.map((group) => {
            const items = group.items.filter((item) => can(item.module))
            return items.length ? (
              <div className="nav-group" key={group.title}>
                <h2>{group.title}</h2>
                {items.map((item) => (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                  >
                    <item.icon size={18} strokeWidth={1.7} />
                    <span>{item.name}</span>
                  </NavLink>
                ))}
              </div>
            ) : null
          })}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-item" onClick={() => setHelp(true)}>
            <CircleHelp size={18} />
            Ayuda de la consola
            <ArrowUpRight size={14} />
          </button>
          <div className="sidebar-user">
            <button className="user-button" onClick={() => setProfile(true)}>
              <span className="avatar">{initials(session.admin.full_name)}</span>
              <span>
                <strong>{session.admin.full_name}</strong>
                <small>{label(session.admin.role)}</small>
              </span>
            </button>
            <button
              className="icon-btn"
              aria-label="Cerrar sesión"
              onClick={() => {
                void endSession()
              }}
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <button
            className="icon-btn menu-toggle"
            aria-label="Abrir navegación"
            aria-expanded={menu}
            aria-controls="sidebar"
            onClick={() => setMenu(!menu)}
          >
            <Menu size={21} />
          </button>
          <div className="breadcrumb">
            <span>{group ? group.charAt(0) + group.slice(1).toLowerCase() : 'Administración'}</span>
            <ChevronRight size={13} />
            <strong>{current?.name || 'AgeCare'}</strong>
          </div>
          <div className="topbar-actions">
            <span className={`environment ${session.demo ? 'environment-demo' : ''}`}>
              <span />
              {session.demo ? 'Demostración' : 'Sesión API'}
            </span>
            <button
              className="icon-btn"
              aria-label="Actualizar información"
              title="Actualizar información"
              disabled={refreshing}
              onClick={() => {
                setRefreshing(true)
                void refresh().finally(() => setRefreshing(false))
              }}
            >
              <RefreshCw size={17} className={refreshing ? 'spin' : ''} />
            </button>
            <span className="topbar-divider" />
            <button
              className="avatar avatar-small"
              aria-label="Ver mi perfil"
              onClick={() => setProfile(true)}
            >
              {initials(session.admin.full_name)}
            </button>
          </div>
        </header>
        <main id="main-content" tabIndex={-1} className="main-content">
          {session.demo && (
            <div className="demo-banner">
              <InfoIcon />
              <span>
                <strong>Espacio de demostración.</strong> Datos de ejemplo; los cambios se guardan
                solo en esta pestaña.
              </span>
              <span className="demo-date">Analítica al {dateTime(DEMO_DATE, false)}</span>
            </div>
          )}
          <Outlet />
        </main>
        <footer className="app-footer">
          <span>
            AgeCare <span aria-hidden="true">·</span> Cuidar también es conectar.
          </span>
          <span>
            America/Santiago <span aria-hidden="true">·</span> v1.0
          </span>
        </footer>
      </div>
      {profile && (
        <Modal title="Mi perfil" onClose={() => setProfile(false)}>
          <div className="modal-body profile-detail">
            <span className="avatar">{initials(session.admin.full_name)}</span>
            <h3>{session.admin.full_name}</h3>
            <p>{session.admin.email}</p>
            <Badge value="neutral" text={label(session.admin.role)} />
            <p>Segundo factor: {session.admin.mfa_enabled ? 'Activado' : 'No activado'}</p>
            <button
              className="btn"
              onClick={() => {
                void endSession()
              }}
            >
              Cerrar sesión
              <LogOut size={16} />
            </button>
          </div>
        </Modal>
      )}
      {help && (
        <Modal title="Ayuda de la consola" onClose={() => setHelp(false)}>
          <div className="modal-body help-content">
            <h3>Encuentra lo que necesitas</h3>
            <p>
              Visión general reúne los indicadores comerciales, el estado de los servicios y la
              adopción de funcionalidades. Operación permite dar seguimiento a tickets y administrar
              contenido.
            </p>
            <h3>Tu acceso depende de tu rol</h3>
            <p>
              Los módulos y las acciones disponibles reflejan los permisos del equipo. Un analista
              puede consultar información; los cambios requieren un rol con permiso de escritura.
            </p>
            <h3>Revisar y guardar</h3>
            <p>
              Abre un registro para consultar su detalle. Los formularios validan los campos y
              confirman si el cambio se guardó. Si ocurre un error, puedes corregir el formulario
              sin perder lo ingresado.
            </p>
            <h3>Datos y períodos</h3>
            <p>
              Las métricas muestran su fecha de actualización. Los planes y el embudo son
              fotografías a una fecha; el selector de período afecta las altas y bajas.
            </p>
            {session.demo && (
              <p>
                Esta sesión usa datos de demostración. Para conectar con la API, cierra sesión e
                ingresa con una cuenta del backend.
              </p>
            )}
          </div>
        </Modal>
      )}
    </div>
  )
}
function InfoIcon() {
  return (
    <span className="demo-info" aria-hidden="true">
      i
    </span>
  )
}
