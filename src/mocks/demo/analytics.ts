import { componentOptions, label } from '../../lib/format'
import type { PeriodKey } from '../../api/types'
import { DEMO_DATE, roles, featureRows } from './constants'
import type { Store } from './store'
export function analytics(path: string, params: URLSearchParams, store: Store): unknown {
  const computed_at = DEMO_DATE
  const key = (params.get('period') || 'current_month') as PeriodKey
  const spans: Record<PeriodKey, number> = {
    today: 1,
    current_week: 5,
    last_7_days: 7,
    current_month: 28,
    last_30_days: 30,
    ytd: 240,
    last_12_months: 365,
  }
  const days = spans[key] || 28
  const count = days > 31 ? 12 : days === 1 ? 12 : Math.min(days, 14)
  const signups = Array.from({ length: count }, (_, i) =>
    Math.round(((days * 48) / count) * (0.65 + ((i * 7) % 11) / 15)),
  )
  const cancellations = signups.map((v, i) => Math.round(v * (0.11 + (i % 4) / 100)))
  const period = {
    key,
    start_date: new Date(Date.parse(DEMO_DATE) - (days - 1) * 86400000).toISOString().slice(0, 10),
    end_date: '2026-08-28',
  }
  const buckets = signups.map((_, i) => ({
    label:
      days > 31
        ? ['Sep', 'Oct', 'Nov', 'Dic', 'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago'][i]
        : days === 1
          ? `${i * 2}:00`
          : `${Math.round(1 + (i * (days - 1)) / (count - 1))}`,
    start: computed_at,
    end: computed_at,
  }))
  if (path.endsWith('/commercial/summary'))
    return {
      period,
      downloads: Math.round(days * 76.4),
      new_users: signups.reduce((a, b) => a + b, 0),
      churned_users: cancellations.reduce((a, b) => a + b, 0),
      churn_rate: 0.032,
      active_users: 9840,
      paying_users: 940,
      paying_share: 940 / 9840,
      mrr_clp: 3460000,
      deltas: { new_users_pct: 0.124, mrr_pct: 0.086, active_users_pct: 0.072 },
      computed_at,
    }
  if (path.endsWith('/registrations'))
    return {
      period,
      granularity: days > 31 ? 'month' : days === 1 ? 'hour' : 'day',
      buckets,
      signups,
      cancellations,
      computed_at,
    }
  if (path.endsWith('/plans'))
    return {
      as_of: '2026-08-28',
      plans: [
        ['free', 'Gratuito', 8900, null, 0, 0.029],
        ['gold', 'Dorado', 610, 1000, 610000, 0.041],
        ['platinum', 'Platino', 240, 10000, 2400000, 0.022],
        ['provider', 'Proveedor', 90, 5000, 450000, 0.018],
      ].map(([plan_code, name, users, price_clp, mrr_clp, monthly_churn]) => ({
        plan_code,
        name,
        users,
        share: Number(users) / 9840,
        price_clp,
        mrr_clp,
        monthly_churn,
      })),
      totals: { users: 9840, mrr_clp: 3460000, monthly_churn: 0.032 },
      computed_at,
    }
  if (path.endsWith('/funnel'))
    return {
      as_of: '2026-08-28',
      stages: [
        ['downloads', 'Descargas', 18400],
        ['registered', 'Registrados', 12850],
        ['active', 'Activos', 9840],
        ['paying', 'De pago', 940],
      ].map(([stage, name, users]) => ({
        stage,
        name,
        users,
        rate_vs_first: Number(users) / 18400,
      })),
      computed_at,
    }
  const components = componentOptions.map(({ value: key, label: name }, i) => ({
    key,
    name,
    status: key === 'ai_assistant' ? 'degraded' : 'operational',
    uptime_30d: key === 'ai_assistant' ? 0.994 : 0.9998,
    latency_p50_ms: [82, 18, 65, 180, 52, 90, 1400, 42, 130][i],
    latency_p95_ms: [184, 45, 150, 480, 180, 230, 4200, 105, 350][i],
    note: key === 'ai_assistant' ? 'Latencia de generación elevada.' : null,
  }))
  if (path === '/ops/status') return { overall: 'degraded', checked_at: computed_at, components }
  if (path === '/ops/latency')
    return {
      window: params.get('window') || '1h',
      computed_at,
      components: components
        .filter((c) => !['push', 'ai_assistant'].includes(c.key))
        .map((c) => ({
          key: c.key,
          name: c.name,
          p50_ms: c.latency_p50_ms,
          p95_ms: c.latency_p95_ms,
          sample_count: 1240,
        })),
    }
  if (path === '/ops/critical-processes')
    return {
      computed_at,
      processes: [
        'Detección de caída → alerta',
        'Registro de dosis → familiar',
        'Grabación musical → sincronización',
      ].map((name, i) => ({
        key: `process-${i}`,
        name,
        chain: [
          'Wearable → API → motor de alertas → push',
          'Aplicación → API → notificación',
          'Dispositivo → almacenamiento → familia',
        ][i],
        p95_seconds: [3.2, 1.8, 5.4][i],
        success_24h: [0.998, 0.999, 0.996][i],
        status: 'operational',
      })),
    }
  const windowDays = Number(params.get('days') || 30)
  if (path === '/metrics/roles/summary')
    return {
      days: windowDays,
      computed_at,
      roles: roles.map((role, i) => ({
        role,
        active_users: Math.round(
          [5310, 1470, 2640, 420][i] * (windowDays === 7 ? 0.7 : windowDays === 90 ? 1.15 : 1),
        ),
        growth_8w: [0.18, 0.13, 0.23, 0.09][i],
        sessions_per_week: [6.2, 11.4, 4.8, 2.1][i],
        avg_session_seconds: [184, 420, 560, 210][i],
        retention_30d: [0.82, 0.91, 0.86, 0.74][i],
      })),
    }
  if (path === '/metrics/roles/weekly-active') {
    const weeks = Number(params.get('weeks') || 8)
    return {
      computed_at,
      weeks: Array.from({ length: weeks }, (_, i) => `S${i + 1}`),
      series: roles.map((role, i) => ({
        role,
        values: Array.from({ length: weeks }, (_, w) =>
          Math.round([5310, 1470, 2640, 420][i] * (0.74 + (w / weeks) * 0.26)),
        ),
      })),
    }
  }
  const tickets = store['/support/tickets']
  if (path === '/support/summary')
    return {
      open: tickets.filter((t) => t.status === 'open').length,
      in_progress: tickets.filter((t) => t.status === 'in_progress').length,
      waiting_user: tickets.filter((t) => t.status === 'waiting_user').length,
      resolved_30d: tickets.filter((t) => ['resolved', 'closed'].includes(String(t.status))).length,
      first_response_hours_avg: 2.4,
      csat_avg: 4.6,
      csat_count: 18,
      deltas: { open_wow: -3, resolved_mom_pct: 0.12, first_response_mom_hours: -0.6 },
      computed_at,
    }
  if (path === '/support/tickets/by-category')
    return {
      days: windowDays,
      total: tickets.length,
      categories: [...new Set(tickets.map((t) => String(t.category)))].map((category) => ({
        category,
        name: label(category),
        count: tickets.filter((t) => t.category === category).length,
        share: tickets.filter((t) => t.category === category).length / tickets.length,
      })),
    }
  const features = featureRows.map(([feature_key, name, values]) => ({
    feature_key,
    name,
    adoption: values.map((v) =>
      v === null
        ? null
        : Math.min(1, (v / 100) * (windowDays === 7 ? 0.8 : windowDays === 90 ? 1.04 : 1)),
    ),
  }))
  if (path.endsWith('/features/adoption')) return { days: windowDays, roles, features, computed_at }
  if (path.endsWith('/features/top'))
    return {
      computed_at,
      top_by_role: roles.map((role, i) => ({
        role,
        features: features
          .filter((f) => f.adoption[i] !== null)
          .map((f) => ({ feature_key: f.feature_key, name: f.name, adoption: f.adoption[i] }))
          .sort((a, b) => Number(b.adoption) - Number(a.adoption))
          .slice(0, Number(params.get('limit') || 1)),
      })),
    }
  if (path.endsWith('/features/alerts')) {
    const threshold = Number(params.get('threshold') || 0.15)
    return {
      computed_at,
      threshold,
      alerts: features
        .filter((f) => f.adoption.some((v) => v !== null && v < threshold))
        .map((f) => ({
          feature_key: f.feature_key,
          name: f.name,
          roles: roles.filter(
            (_, i) => f.adoption[i] !== null && Number(f.adoption[i]) < threshold,
          ),
          adoption: f.adoption.filter((v) => v !== null && v < threshold),
          expected_low: f.feature_key === 'sos',
          note:
            f.feature_key === 'sos'
              ? 'Uso bajo por diseño: es una función de emergencia.'
              : 'Revisar el descubrimiento y la experiencia de esta funcionalidad.',
        })),
    }
  }
  return undefined
}
