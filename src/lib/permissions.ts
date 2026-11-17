import type { Admin, AdminRole, IncidentStatus, Module, TicketStatus } from '../api/types'

export const readPermissions: Record<Module, AdminRole[]> = {
  metrics: ['admin', 'analyst', 'support'],
  ops: ['admin', 'analyst', 'support'],
  support: ['admin', 'analyst', 'support'],
  content: ['admin', 'editor'],
  marketplace: ['admin', 'editor', 'moderator'],
  moderation: ['admin', 'moderator'],
  settings: ['admin'],
  legal: ['admin'],
  staff: ['admin'],
  audit: ['admin'],
  // Módulos integrados en el Sprint 4 (matriz de `app/enums.py` del backend).
  games: ['admin', 'analyst', 'support', 'editor', 'moderator'],
  billing: ['admin', 'analyst', 'support'],
  billing_refunds: ['admin'],
}
const writePermissions: Partial<Record<Module, AdminRole[]>> = {
  ops: ['admin', 'support'],
  support: ['admin', 'support'],
  content: ['admin', 'editor'],
  marketplace: ['admin', 'editor'],
  moderation: ['admin', 'moderator'],
  settings: ['admin'],
  legal: ['admin'],
  staff: ['admin'],
  games: ['admin', 'editor'],
  billing: ['admin'],
  billing_refunds: ['admin'],
}
export function canAccess(admin: Admin | undefined, module: Module, write = false) {
  if (!admin) return false
  if (admin.permissions && !admin.permissions.includes(module)) return false
  return (write ? writePermissions[module] : readPermissions[module])?.includes(admin.role) ?? false
}
// Espec. 8.4: open → in_progress → waiting_user | resolved; waiting_user → in_progress;
// resolved → closed (o reapertura a in_progress). La BD rechaza cualquier otra.
export const ticketTransitions: Record<TicketStatus, TicketStatus[]> = {
  open: ['in_progress'],
  in_progress: ['waiting_user', 'resolved'],
  waiting_user: ['in_progress'],
  resolved: ['in_progress', 'closed'],
  closed: [],
}
// Espec. 5.5/5.6: un incidente nace en investigating y se cierra con resolved; un mantenimiento
// nace en observing y solo se cierra con completed.
const incidentTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  investigating: ['observing', 'resolved'],
  observing: ['resolved'],
  resolved: [],
  completed: [],
}
const maintenanceTransitions: Record<IncidentStatus, IncidentStatus[]> = {
  investigating: ['observing'],
  observing: ['completed'],
  resolved: [],
  completed: [],
}
export function incidentNextStatuses(status: string, maintenance: boolean): IncidentStatus[] {
  const table = maintenance ? maintenanceTransitions : incidentTransitions
  return table[status as IncidentStatus] ?? []
}
