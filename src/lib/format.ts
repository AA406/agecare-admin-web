export const number = (n: number | null | undefined) =>
  n == null ? '—' : new Intl.NumberFormat('es-CL', { maximumFractionDigits: 1 }).format(n)
export const percent = (n: number | null | undefined, digits = 1) =>
  n == null
    ? '—'
    : new Intl.NumberFormat('es-CL', { style: 'percent', maximumFractionDigits: digits }).format(n)
export const currency = (n: number | null | undefined) =>
  n == null
    ? '—'
    : new Intl.NumberFormat('es-CL', {
        style: 'currency',
        currency: 'CLP',
        maximumFractionDigits: 0,
      }).format(n)
export function dateTime(value: string | null | undefined, time = true) {
  if (!value) return '—'
  const date = new Date(value.length === 10 ? `${value}T12:00:00` : value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('es-CL', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    ...(time ? ({ hour: '2-digit', minute: '2-digit' } as const) : {}),
    timeZone: 'America/Santiago',
  }).format(date)
}
export const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0])
    .join('')
    .toUpperCase()
export const labels: Record<string, string> = {
  admin: 'Administrador',
  analyst: 'Analista',
  support: 'Soporte',
  editor: 'Editor',
  moderator: 'Moderador',
  family: 'Familiar',
  caregiver: 'Cuidadora',
  elder: 'Adulto mayor',
  doctor: 'Médico',
  operational: 'Operativo',
  degraded: 'Degradado',
  outage: 'Interrupción',
  investigating: 'En investigación',
  observing: 'En observación',
  completed: 'Completado',
  open: 'Abierto',
  in_progress: 'En curso',
  waiting_user: 'Espera al usuario',
  resolved: 'Resuelto',
  closed: 'Cerrado',
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
  critical: 'Crítica',
  account_access: 'Acceso y cuenta',
  wearable_sync: 'Wearable y sincronización',
  alerts_push: 'Alertas y notificaciones',
  billing_plans: 'Pagos y planes',
  medications: 'Medicamentos',
  other: 'Otros',
  draft: 'Borrador',
  published: 'Publicado',
  archived: 'Archivado',
  pending: 'Pendiente',
  approved: 'Aprobado',
  suspended: 'Suspendido',
  rejected: 'Rechazado',
  joke: 'Humor',
  news: 'Noticia',
  review: 'Reseña',
  caregiver_profile: 'Perfil de cuidadora',
  photo: 'Fotografía',
  chat_message: 'Mensaje',
  terms: 'Términos de servicio',
  privacy: 'Política de privacidad',
  offensive: 'Contenido ofensivo',
  spam: 'Spam',
  off_topic: 'Fuera de tema',
  api_core: 'API central',
  database: 'Base de datos',
  auth: 'Autenticación',
  push: 'Notificaciones push',
  alert_engine: 'Motor de alertas',
  wearable_ingest: 'Ingesta de wearables',
  ai_assistant: 'Asistente IA',
  storage: 'Almacenamiento',
  music_sync: 'Director Musical',
  app: 'Aplicación',
  email: 'Correo',
  phone: 'Teléfono',
  console: 'Consola',
  game: 'Juego',
  gratuito: 'Gratuito',
  dorado: 'Dorado',
  platino: 'Platino',
  free: 'Gratuito',
  gold: 'Dorado',
  platinum: 'Platino',
  provider: 'Proveedor',
  active: 'Activa',
  inactive: 'Inactivo',
  incomplete: 'Pendiente de pago',
  past_due: 'En mora',
  canceled: 'Cancelada',
  expired: 'Expirada',
  authorized: 'Aprobado',
  failed: 'Rechazado',
  unknown: 'Sin confirmar',
  refunded: 'Reembolsado',
  partially_refunded: 'Reembolso parcial',
  succeeded: 'Realizado',
  initial: 'Primer cobro',
  renewal: 'Renovación',
  retry: 'Reintento',
  manual: 'Manual',
  user_request: 'Solicitud del usuario',
  payment_failed: 'Pago fallido',
  fraud: 'Fraude',
  plan_change: 'Cambio de plan',
  id_card: 'Cédula de identidad',
  background_check: 'Certificado de antecedentes',
  certificate: 'Certificado',
}
export const label = (key: string) => labels[key] || key
export const roleColors = {
  family: '#0E7C7B',
  caregiver: '#D65F42',
  elder: '#D9A300',
  doctor: '#3A5A7C',
}
export const options = (keys: string[]) => keys.map((value) => ({ value, label: label(value) }))
// Etiquetas propias: `privacy` también es un tipo de documento legal y `labels` lo nombra así.
export const rejectReasons = [
  { value: 'offensive', label: 'Contenido ofensivo' },
  { value: 'spam', label: 'Spam' },
  { value: 'privacy', label: 'Privacidad o datos personales' },
  { value: 'off_topic', label: 'Fuera de tema' },
  { value: 'other', label: 'Otro motivo' },
]
export const categories = options([
  'account_access',
  'wearable_sync',
  'alerts_push',
  'billing_plans',
  'medications',
  'other',
])
export const priorities = options(['low', 'medium', 'high', 'critical'])
export const statuses = options(['open', 'in_progress', 'waiting_user', 'resolved', 'closed'])
export const adminRoles = options(['admin', 'analyst', 'support', 'editor', 'moderator'])
export const componentOptions = options([
  'api_core',
  'database',
  'auth',
  'push',
  'alert_engine',
  'wearable_ingest',
  'ai_assistant',
  'storage',
  'music_sync',
])

export function exportCsv(filename: string, headers: string[], rows: unknown[][]) {
  const safe = (value: unknown) => {
    let text = String(value ?? '')
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return `"${text.replace(/"/g, '""')}"`
  }
  const csv = '\uFEFF' + [headers, ...rows].map((row) => row.map(safe).join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
