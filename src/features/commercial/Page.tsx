import { useSearchParams } from 'react-router-dom'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowDownToLine,
  CreditCard,
  Download,
  TrendingUp,
  UserMinus,
  UserPlus,
  Users,
} from 'lucide-react'
import { Card, DataTable, Empty, Kpi, PageHeading, QueryState } from '../../components/ui'
import { useApi } from '../../lib/queries'
import { currency, dateTime, exportCsv, number, percent } from '../../lib/format'
import type { CommercialSummary, Funnel, PeriodKey, Plans, Registrations } from '../../api/types'

const periods: { key: PeriodKey; name: string }[] = [
  { key: 'today', name: 'Hoy' },
  { key: 'current_week', name: 'Esta semana' },
  { key: 'last_7_days', name: '7 días' },
  { key: 'current_month', name: 'Este mes' },
  { key: 'last_30_days', name: '30 días' },
  { key: 'ytd', name: 'Este año' },
  { key: 'last_12_months', name: '12 meses' },
]
const planColors = ['#DCE4EE', '#D9A300', '#3A5A7C', '#0E7C7B']
export default function Commercial() {
  const [params, setParams] = useSearchParams()
  const selected = params.get('period') as PeriodKey
  const period = periods.some((p) => p.key === selected) ? selected : 'current_month'
  const summary = useApi<CommercialSummary>(`/metrics/commercial/summary?period=${period}`)
  const registrations = useApi<Registrations>(`/metrics/commercial/registrations?period=${period}`)
  const plans = useApi<Plans>('/metrics/commercial/plans')
  const funnel = useApi<Funnel>('/metrics/commercial/funnel')
  return (
    <>
      <PageHeading
        title="Uso comercial"
        description="Conoce cómo crece nuestra comunidad y evoluciona el negocio."
        action={
          <button
            className="btn"
            disabled={!summary.data || summary.isError}
            onClick={() => {
              const d = summary.data!
              exportCsv(
                `agecare-comercial-${period}.csv`,
                ['Indicador', 'Valor', 'Desde', 'Hasta', 'Actualizado'],
                [
                  ['Descargas', d.downloads],
                  ['Altas', d.new_users],
                  ['Bajas', d.churned_users],
                  ['Usuarios activos', d.active_users],
                  ['Usuarios de pago', d.paying_users],
                  ['MRR CLP', d.mrr_clp],
                ].map((row) => [...row, d.period.start_date, d.period.end_date, d.computed_at]),
              )
            }}
          >
            <ArrowDownToLine size={16} />
            Exportar resumen
          </button>
        }
      />
      <div className="period-bar">
        <div className="segmented" role="group" aria-label="Período comercial">
          {periods.map((p) => (
            <button
              aria-pressed={p.key === period}
              className={p.key === period ? 'selected' : ''}
              key={p.key}
              onClick={() => setParams({ period: p.key })}
            >
              {p.name}
            </button>
          ))}
        </div>
        {summary.data && (
          <span className="period-dates">
            {dateTime(summary.data.period.start_date, false)} —{' '}
            {dateTime(summary.data.period.end_date, false)}
          </span>
        )}
      </div>
      <QueryState query={summary}>
        {(d) => (
          <>
            <div className="kpi-grid kpi-six">
              <Kpi
                title="Descargas"
                value={number(d.downloads)}
                icon={<Download size={17} />}
                note="En el período"
              />
              <Kpi
                title="Nuevos usuarios"
                value={number(d.new_users)}
                icon={<UserPlus size={17} />}
                delta={d.deltas.new_users_pct}
                note="vs. período anterior"
              />
              <Kpi
                title="Bajas de usuarios"
                value={number(d.churned_users)}
                icon={<UserMinus size={17} />}
                note={`${percent(d.churn_rate)} de bajas`}
              />
              <Kpi
                title="Usuarios activos"
                value={number(d.active_users)}
                icon={<Users size={17} />}
                delta={d.deltas.active_users_pct}
                note="vs. período anterior"
              />
              <Kpi
                title="Usuarios de pago"
                value={number(d.paying_users)}
                icon={<CreditCard size={17} />}
                note={`${percent(d.paying_share)} de los activos`}
              />
              <Kpi
                title="MRR mensual"
                value={currency(d.mrr_clp)}
                icon={<TrendingUp size={17} />}
                delta={d.deltas.mrr_pct}
                note="Ingresos recurrentes · CLP"
              />
            </div>
            <p className="freshness">
              Datos calculados el {dateTime(d.computed_at)} · Comparación con el período anterior
              equivalente.
            </p>
          </>
        )}
      </QueryState>
      <div className="grid-commercial">
        <Card
          title="Altas y bajas de usuarios"
          subtitle="Evolución de los registros en el período seleccionado"
          action={
            <div className="chart-legend">
              <span>
                <i style={{ background: '#0E7C7B' }} />
                Altas
              </span>
              <span>
                <i style={{ background: '#D65F42' }} />
                Bajas
              </span>
            </div>
          }
        >
          <QueryState query={registrations}>
            {(d) => {
              // Sin intervalos no hay serie: un período vacío no se presenta como «0 altas».
              if (d.buckets.length === 0)
                return (
                  <Empty
                    title="Sin registros en este período"
                    description="Aún no hay altas ni bajas para mostrar. Prueba con un período más amplio."
                  />
                )
              const points = d.buckets.map((b, i) => ({
                name: b.label,
                Altas: d.signups[i],
                Bajas: d.cancellations[i],
              }))
              return (
                <>
                  <div className="chart-summary">
                    <strong>{number(d.signups.reduce((a, b) => a + b, 0))}</strong>
                    <span>altas en el período</span>
                  </div>
                  <div
                    className="chart"
                    role="img"
                    aria-label={`Altas y bajas. Último intervalo: ${d.signups.at(-1) ?? 0} altas y ${d.cancellations.at(-1) ?? 0} bajas. Tabla de datos disponible debajo.`}
                  >
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={points}
                        margin={{ top: 15, right: 12, left: -22, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="signup-fill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0E7C7B" stopOpacity={0.17} />
                            <stop offset="100%" stopColor="#0E7C7B" stopOpacity={0.01} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid stroke="#E3DED4" strokeDasharray="3 5" vertical={false} />
                        <XAxis
                          dataKey="name"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: '#5B6573', fontSize: 12 }}
                          minTickGap={24}
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: '#5B6573', fontSize: 12 }}
                        />
                        <Tooltip
                          contentStyle={{ borderRadius: 12, borderColor: '#E3DED4', fontSize: 14 }}
                          formatter={(value) => number(Number(value))}
                        />
                        <Area
                          isAnimationActive={false}
                          type="monotone"
                          dataKey="Altas"
                          stroke="#0E7C7B"
                          strokeWidth={2.5}
                          fill="url(#signup-fill)"
                        />
                        <Line
                          isAnimationActive={false}
                          type="monotone"
                          dataKey="Bajas"
                          stroke="#D65F42"
                          strokeWidth={2}
                          dot={false}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  </div>
                  <details className="data-details">
                    <summary>Ver datos de la gráfica</summary>
                    <DataTable
                      caption="Altas y bajas por intervalo"
                      rows={points}
                      rowKey={(r) => r.name}
                      columns={[
                        { header: 'Intervalo', render: (r) => r.name },
                        { header: 'Altas', render: (r) => number(r.Altas) },
                        { header: 'Bajas', render: (r) => number(r.Bajas) },
                      ]}
                    />
                  </details>
                </>
              )
            }}
          </QueryState>
        </Card>
        <Card title="Distribución de planes" subtitle="Usuarios activos por plan">
          <QueryState query={plans}>
            {(d) => (
              <>
                <div className="chart-summary">
                  <strong>{number(d.totals.users)}</strong>
                  <span>usuarios activos</span>
                </div>
                <div className="plan-stack" aria-label="Participación de usuarios por plan">
                  {d.plans.map((p, i) => (
                    <div
                      key={p.plan_code}
                      style={{ width: `${p.share * 100}%`, background: planColors[i] }}
                      title={`${p.name}: ${percent(p.share)}`}
                    />
                  ))}
                </div>
                <div className="plan-list">
                  {d.plans.map((p, i) => (
                    <div className="plan-row" key={p.plan_code}>
                      <span>
                        <i style={{ background: planColors[i] }} />
                        {p.name}
                      </span>
                      <strong>{number(p.users)}</strong>
                      <span>{percent(p.share)}</span>
                    </div>
                  ))}
                </div>
                <div className="plan-total">
                  <span>Ingresos recurrentes mensuales</span>
                  <strong>
                    {currency(d.totals.mrr_clp)} <small>CLP</small>
                  </strong>
                </div>
                <p className="card-note">Fotografía al {dateTime(d.as_of, false)}</p>
              </>
            )}
          </QueryState>
        </Card>
      </div>
      <Card title="Embudo de adquisición" subtitle="Desde la primera descarga hasta la suscripción">
        <QueryState query={funnel}>
          {(d) => (
            <>
              <div className="funnel">
                {d.stages.map((stage, i) => (
                  <div className="funnel-stage" key={stage.stage}>
                    <div className="funnel-step">
                      <span>0{i + 1}</span>
                      {stage.name}
                    </div>
                    <strong>{number(stage.users)}</strong>
                    <div className="funnel-track">
                      <span
                        style={{
                          width: `${Math.max(2, stage.rate_vs_first * 100)}%`,
                          background: ['#DCE4EE', '#3A5A7C', '#1B9594', '#0E7C7B'][i],
                        }}
                      />
                    </div>
                    <small>{percent(stage.rate_vs_first)} de las descargas</small>
                  </div>
                ))}
              </div>
              <p className="card-note">
                Acumulado al {dateTime(d.as_of, false)} · Este indicador no cambia con el selector
                de período.
              </p>
            </>
          )}
        </QueryState>
      </Card>
      <Card title="Detalle de planes" subtitle="Composición de ingresos y bajas mensuales">
        <QueryState query={plans}>
          {(d) => (
            <DataTable
              caption="Detalle comercial de planes"
              rows={d.plans}
              rowKey={(p) => p.plan_code}
              columns={[
                { header: 'Plan', render: (p) => <strong>{p.name}</strong> },
                { header: 'Usuarios', render: (p) => number(p.users), className: 'numeric' },
                { header: 'Participación', render: (p) => percent(p.share), className: 'numeric' },
                {
                  header: 'Precio CLP',
                  render: (p) => currency(p.price_clp),
                  className: 'numeric',
                },
                { header: 'MRR CLP', render: (p) => currency(p.mrr_clp), className: 'numeric' },
                {
                  header: 'Bajas mensuales',
                  render: (p) => percent(p.monthly_churn),
                  className: 'numeric',
                },
              ]}
            />
          )}
        </QueryState>
      </Card>
    </>
  )
}
