import type { Admin, AdminRole, Module, TicketStatus } from '../api/types'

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
}
export function canAccess(admin: Admin | undefined, module: Module, write = false) {
  if (!admin) return false
  if (admin.permissions && !admin.permissions.includes(module)) return false
  return (write ? writePermissions[module] : readPermissions[module])?.includes(admin.role) ?? false
}
export const ticketTransitions: Record<TicketStatus, TicketStatus[]> = {
  open: ['in_progress', 'resolved'],
  in_progress: ['waiting_user', 'resolved'],
  waiting_user: ['in_progress', 'resolved'],
  resolved: ['in_progress', 'closed'],
  closed: [],
}
