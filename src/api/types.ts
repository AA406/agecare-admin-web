export type AdminRole = 'admin' | 'analyst' | 'support' | 'editor' | 'moderator'
export type Module =
  | 'metrics'
  | 'ops'
  | 'support'
  | 'content'
  | 'marketplace'
  | 'moderation'
  | 'settings'
  | 'legal'
  | 'staff'
  | 'audit'
export type AppRole = 'family' | 'caregiver' | 'elder' | 'doctor'
export type PeriodKey =
  | 'today'
  | 'current_week'
  | 'last_7_days'
  | 'current_month'
  | 'last_30_days'
  | 'ytd'
  | 'last_12_months'
export interface Admin {
  id: string
  full_name: string
  email: string
  role: AdminRole
  mfa_enabled: boolean
  permissions?: Module[]
}
export interface Session {
  access_token: string
  refresh_token: string
  admin: Admin
  demo?: boolean
}
export interface Page<T> {
  items: T[]
  page: number
  page_size: number
  total: number
}
export interface Period {
  key: PeriodKey
  start_date: string
  end_date: string
}
export interface CommercialSummary {
  period: Period
  downloads: number
  new_users: number
  churned_users: number
  churn_rate: number
  active_users: number
  paying_users: number
  paying_share: number
  mrr_clp: number
  deltas: { new_users_pct: number | null; mrr_pct: number | null; active_users_pct: number | null }
  computed_at: string
}
export interface Registrations {
  period: Period
  granularity: string
  buckets: { label: string; start: string; end: string }[]
  signups: number[]
  cancellations: number[]
  computed_at: string
}
export interface Plan {
  plan_code: string
  name: string
  users: number
  share: number
  price_clp: number | null
  mrr_clp: number
  monthly_churn: number
}
export interface Plans {
  as_of: string
  plans: Plan[]
  totals: { users: number; mrr_clp: number; monthly_churn: number }
  computed_at: string
}
export interface Funnel {
  as_of: string
  stages: { stage: string; name: string; users: number; rate_vs_first: number }[]
  computed_at: string
}
export type ComponentStatus = 'operational' | 'degraded' | 'outage'
export interface OpsComponent {
  key: string
  name: string
  status: ComponentStatus
  uptime_30d: number
  latency_p50_ms: number | null
  latency_p95_ms: number | null
  note: string | null
}
export interface OpsStatus {
  overall: ComponentStatus
  checked_at: string
  components: OpsComponent[]
}
export interface Latency {
  window: string
  components: { key: string; name: string; p50_ms: number; p95_ms: number; sample_count: number }[]
  computed_at: string
}
export interface CriticalProcesses {
  processes: {
    key: string
    name: string
    chain: string
    p95_seconds: number
    success_24h: number
    status: ComponentStatus
  }[]
  computed_at: string
}
export interface RoleSummary {
  days: number
  roles: {
    role: AppRole
    active_users: number
    growth_8w: number
    sessions_per_week: number
    avg_session_seconds: number
    retention_30d: number
  }[]
  computed_at: string
}
export interface WeeklyActive {
  weeks: string[]
  series: { role: AppRole; values: number[] }[]
  computed_at: string
}
export interface SupportSummary {
  open: number
  in_progress: number
  waiting_user: number
  resolved_30d: number
  first_response_hours_avg: number
  csat_avg: number | null
  csat_count: number
  deltas: {
    open_wow: number
    resolved_mom_pct: number | null
    first_response_mom_hours: number | null
  }
  computed_at: string
}
export interface ByCategory {
  days: number
  total: number
  categories: { category: string; name: string; count: number; share: number }[]
}
export interface Adoption {
  days: number
  roles: AppRole[]
  features: { feature_key: string; name: string; adoption: (number | null)[] }[]
  computed_at: string
}
export interface FeatureAlerts {
  threshold: number
  alerts: {
    feature_key: string
    name: string
    roles: AppRole[]
    adoption: number[]
    expected_low: boolean
    note: string | null
  }[]
  computed_at: string
}
export interface FeatureTop {
  top_by_role: {
    role: AppRole
    features: { feature_key: string; name: string; adoption: number }[]
  }[]
  computed_at: string
}
export type TicketStatus = 'open' | 'in_progress' | 'waiting_user' | 'resolved' | 'closed'
export interface Ticket {
  id: string
  number: number
  subject: string
  description?: string
  requester: { user_id: string | null; name: string; role: AppRole | null; email: string }
  category: string
  priority: string
  status: TicketStatus
  assigned_to: { admin_id: string; name: string } | null
  channel: string
  created_at: string
  updated_at: string
  first_response_at: string | null
  requester_context?: Record<string, unknown> | null
  replies_count?: number
  csat?: { score: number; comment: string | null } | null
}
export interface Reply {
  id: string
  ticket_id: string
  author_type: string
  author_name: string
  body: string
  internal: boolean
  created_at: string
}
export interface Staff extends Admin {
  is_active: boolean
  last_login_at: string | null
  created_at: string
}
export type IncidentStatus = 'investigating' | 'observing' | 'resolved' | 'completed'
export interface Incident {
  id: string
  title: string
  component_key: string | null
  severity: string
  status: string
  description: string
  resolution: string | null
  is_maintenance: boolean
  started_at: string
  resolved_at: string | null
  updated_at: string
}
export interface ContentItem {
  id: string
  type: string
  title: string
  body: string
  audio_available: boolean
  tags: string[]
  status: string
  publish_at: string | null
  published_at: string | null
  created_by_name: string | null
  updated_at: string
}
export interface Caregiver {
  caregiver_id: string
  name: string
  zone: string
  specialties: string[]
  languages: string[]
  certifications_count: number
  rating_avg: number | null
  reviews_count: number
  status: string
  submitted_at: string
  reviewed_by_name: string | null
  internal_note: string | null
}
export interface Product {
  id: string
  name: string
  category: string
  vendor: string
  price_clp: number | null
  external_url: string
  image_url: string | null
  status: string
  updated_at: string
}
export interface ModerationItem {
  id: string
  type: string
  content: Record<string, unknown>
  author: Record<string, unknown>
  reported_by: Record<string, unknown> | null
  report_reason: string | null
  status: string
  decided_by_name: string | null
  decided_at: string | null
  created_at: string
}
export interface Setting {
  key: string
  value: unknown
  schema: Record<string, unknown>
  description: string
  updated_by: Record<string, unknown> | null
  updated_at: string | null
  version: number
}
export interface LegalDocument {
  doc_type: 'terms' | 'privacy'
  current: {
    version_id: string
    semver: string
    published_at: string | null
    effective_date: string
    requires_reacceptance: boolean
  } | null
  drafts: {
    version_id: string
    semver: string
    created_by_name: string | null
    updated_at: string
  }[]
}
export interface AuditEntry {
  id: string
  actor: Record<string, unknown>
  action: string
  entity_type: string | null
  entity_id: string | null
  before: Record<string, unknown> | null
  after: Record<string, unknown> | null
  ip: string | null
  user_agent: string | null
  created_at: string
}
