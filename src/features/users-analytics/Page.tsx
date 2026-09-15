import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ArrowRight, Clock3, Users } from 'lucide-react'

import type { ByCategory, RoleSummary, SupportSummary, WeeklyActive } from '../../api/types'

import { Card, DataTable, Empty, Filter, Kpi, PageHeading, QueryState } from '../../components/ui'

import { useApi } from '../../lib/queries'
import { label, number, percent, roleColors } from '../../lib/format'

export default function UsersAnalytics() {
  const [days, setDays] = useState('30')
  const roles = useApi<RoleSummary>(`/metrics/roles/summary?days=${days}`)
  const weekly = useApi<WeeklyActive>('/metrics/roles/weekly-active?weeks=8')
  const summary = useApi<SupportSummary>('/support/summary')
  const categories = useApi<ByCategory>(`/support/tickets/by-category?days=${days}`)
  return (
    <>
      <PageHeading
        eyebrow="LAS PERSONAS EN EL CENTRO"
        title="Usuarios y soporte"
        description="Entiende a nuestra comunidad y la calidad de su acompañamiento."
        action={
          <Filter
            label="Período de usuarios"
            value={days}
            onChange={setDays}
            options={['7', '30', '90'].map((value) => ({ value, label: `Últimos ${value} días` }))}
          />
        }
      />
      <QueryState query={roles}>
        {(d) => (
          <div className="kpi-grid kpi-four">
            {d.roles.map((r) => (
              <Kpi
                key={r.role}
                title={label(r.role)}
                value={number(r.active_users)}
                delta={r.growth_8w}
                note="crecimiento en 8 semanas"
                icon={<Users size={18} color={roleColors[r.role]} />}
              />
            ))}
          </div>
        )}
      </QueryState>
      <Card
        title="Usuarios activos por semana"
        subtitle="Una mirada a la participación durante las últimas 8 semanas"
      >
        <QueryState query={weekly}>
          {(d) => {
            const points = d.weeks.map((week, i) =>
              Object.fromEntries([['week', week], ...d.series.map((s) => [s.role, s.values[i]])]),
            )
            return (
              <>
                <div className="chart-legend spaced">
                  {d.series.map((s) => (
                    <span key={s.role}>
                      <i style={{ background: roleColors[s.role] }} />
                      {label(s.role)} <strong>{number(s.values.at(-1))}</strong>
                    </span>
                  ))}
                </div>
                <div
                  className="chart chart-tall"
                  role="img"
                  aria-label="Evolución semanal por rol. Los valores más recientes aparecen en la leyenda; la tabla incluye cada semana."
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={points} margin={{ top: 12, right: 12, left: -12, bottom: 0 }}>
                      <CartesianGrid stroke="#E3DED4" strokeDasharray="3 5" vertical={false} />
                      <XAxis
                        dataKey="week"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: '#5B6573' }}
                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 12, fill: '#5B6573' }}
                      />
                      <Tooltip
                        formatter={(value, name) => [number(Number(value)), label(String(name))]}
                        contentStyle={{ borderRadius: 12, borderColor: '#E3DED4' }}
                      />
                      {d.series.map((s) => (
                        <Line
                          isAnimationActive={false}
                          key={s.role}
                          dataKey={s.role}
                          stroke={roleColors[s.role]}
                          strokeWidth={2.5}
                          dot={false}
                        />
                      ))}
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <details className="data-details">
                  <summary>Ver datos semanales</summary>
                  <DataTable
                    caption="Usuarios activos por semana y rol"
                    rows={points}
                    rowKey={(r) => String(r.week)}
                    columns={[
                      { header: 'Semana', render: (r) => String(r.week) },
                      ...d.series.map((s) => ({
                        header: label(s.role),
                        render: (r: Record<string, unknown>) => number(Number(r[s.role])),
                      })),
                    ]}
                  />
                </details>
              </>
            )
          }}
        </QueryState>
      </Card>
      <Card title="Participación por perfil" subtitle="Frecuencia, duración y retención">
        <QueryState query={roles}>
          {(d) => (
            <DataTable
              caption="Métricas de participación por rol"
              rows={d.roles}
              rowKey={(r) => r.role}
              columns={[
                { header: 'Perfil', render: (r) => <strong>{label(r.role)}</strong> },
                { header: 'Activos', render: (r) => number(r.active_users), className: 'numeric' },
                {
                  header: 'Sesiones / semana',
                  render: (r) => number(r.sessions_per_week),
                  className: 'numeric',
                },
                {
                  header: 'Duración media',
                  render: (r) => `${number(r.avg_session_seconds / 60)} min`,
                  className: 'numeric',
                },
                {
                  header: 'Retención 30 días',
                  render: (r) => percent(r.retention_30d),
                  className: 'numeric',
                },
              ]}
            />
          )}
        </QueryState>
      </Card>
      <div className="section-heading">
        <div>
          <h2>Un equipo que acompaña</h2>
          <p>Atención y satisfacción de los usuarios</p>
        </div>
        <Link className="text-btn" to="/soporte">
          Ver tickets
          <ArrowRight size={16} />
        </Link>
      </div>
      <QueryState query={summary}>
        {(d) => (
          <div className="kpi-grid kpi-four">
            <Kpi
              title="Tickets abiertos"
              value={number(d.open)}
              note={`${d.in_progress} en curso · ${d.waiting_user} en espera`}
            />
            <Kpi
              title="Resueltos en 30 días"
              value={number(d.resolved_30d)}
              delta={d.deltas.resolved_mom_pct}
              note="vs. 30 días anteriores"
            />
            <Kpi
              title="Primera respuesta"
              value={`${number(d.first_response_hours_avg)} h`}
              note="Tiempo promedio"
              icon={<Clock3 size={18} />}
            />
            <Kpi
              title="Satisfacción CSAT"
              value={d.csat_avg == null ? '—' : `${number(d.csat_avg)} / 5`}
              note={`${d.csat_count} evaluaciones recibidas`}
            />
          </div>
        )}
      </QueryState>
      <Card
        title="Motivos de contacto"
        subtitle={`Distribución de tickets en los últimos ${days} días`}
      >
        <QueryState query={categories}>
          {(d) =>
            d.total ? (
              <div className="category-grid">
                {d.categories.map((c) => (
                  <div className="bar-item" key={c.category}>
                    <div>
                      <span>{c.name}</span>
                      <strong>
                        {number(c.count)} <small>· {percent(c.share)}</small>
                      </strong>
                    </div>
                    <div className="bar-track">
                      <span style={{ width: `${c.share * 100}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty title="Sin tickets en este período" />
            )
          }
        </QueryState>
      </Card>
    </>
  )
}
