import { useState } from 'react'

import { Activity, ArrowUpRight, Plus, ShieldCheck } from 'lucide-react'
import { saveIncident } from './api'
import type { CriticalProcesses, Incident, Latency, OpsStatus, Page } from '../../api/types'
import { useAuth } from '../../auth/AuthProvider'
import {
  Badge,
  Card,
  DataTable,
  Filter,
  FormDialog,
  PageHeading,
  Pagination,
  QueryState,
  useToast,
} from '../../components/ui'
import type { Field } from '../../components/ui'
import { useApi, useRefresh } from '../../lib/queries'
import { componentOptions, dateTime, label, number, options, percent } from '../../lib/format'

export default function Operations() {
  const { can } = useAuth()
  const [edit, setEdit] = useState<Incident | 'new' | null>(null)
  const [page, setPage] = useState(1)
  const [filter, setFilter] = useState('')
  const [window, setWindow] = useState('1h')
  const refresh = useRefresh('/ops', '/audit-log')
  const toast = useToast()
  const status = useApi<OpsStatus>('/ops/status', { refetchInterval: 60000 })
  const latency = useApi<Latency>(`/ops/latency?window=${window}`)
  const processes = useApi<CriticalProcesses>('/ops/critical-processes')
  const incidents = useApi<Page<Incident>>(
    `/ops/incidents?days=30&page=${page}&page_size=10${filter ? `&status=${filter}` : ''}`,
  )
  const fields: Field[] =
    edit === 'new'
      ? [
          {
            name: 'title',
            label: 'Título del incidente',
            required: true,
            minLength: 5,
            maxLength: 160,
          },
          {
            name: 'component_key',
            label: 'Componente',
            type: 'select',
            options: [{ value: '', label: 'General' }, ...componentOptions],
          },
          {
            name: 'severity',
            label: 'Impacto',
            type: 'select',
            options: options(['degraded', 'outage']),
          },
          {
            name: 'description',
            label: 'Descripción',
            type: 'textarea',
            required: true,
            maxLength: 4000,
          },
          {
            name: 'started_at',
            label: 'Fecha y hora de inicio',
            type: 'datetime-local',
            required: true,
          },
          { name: 'is_maintenance', label: 'Es un mantenimiento programado', type: 'checkbox' },
        ]
      : [
          {
            name: 'status',
            label: 'Estado',
            type: 'select',
            options: options(
              edit && edit.is_maintenance
                ? ['observing', 'completed', 'resolved']
                : ['investigating', 'observing', 'resolved'],
            ),
          },
          {
            name: 'description',
            label: 'Descripción',
            type: 'textarea',
            maxLength: 4000,
            required: true,
          },
          {
            name: 'resolution',
            label: 'Resolución',
            type: 'textarea',
            maxLength: 2000,
            hint: 'Obligatoria para resolver o completar un incidente.',
          },
        ]
  return (
    <>
      <PageHeading
        eyebrow="CONTINUIDAD DEL SERVICIO"
        title="Estado operativo"
        description="Supervisa los servicios que mantienen conectado el cuidado."
        action={
          can('ops', true) && (
            <button className="btn btn-primary" onClick={() => setEdit('new')}>
              <Plus size={17} />
              Registrar incidente
            </button>
          )
        }
      />
      <QueryState query={status}>
        {(d) => (
          <>
            <div
              className={`system-banner ${d.overall === 'operational' ? 'system-good' : 'system-warning'}`}
            >
              <div className="system-icon">
                <Activity size={25} />
              </div>
              <div>
                <h2>
                  {d.overall === 'operational'
                    ? 'Todos los sistemas están operativos'
                    : d.overall === 'degraded'
                      ? 'El sistema presenta una degradación'
                      : 'Hay una interrupción del servicio'}
                </h2>
                <p>Última comprobación: {dateTime(d.checked_at)} · Se actualiza cada minuto</p>
              </div>
              <Badge value={d.overall} />
            </div>
            <div className="component-grid">
              {d.components.map((c) => (
                <Card key={c.key} className="component-card">
                  <div className="component-title">
                    <h3>{c.name}</h3>
                    <Badge value={c.status} />
                  </div>
                  <div className="component-status-line" aria-hidden="true">
                    <span
                      className={
                        c.status === 'operational' ? 'status-line-ok' : 'status-line-warning'
                      }
                    />
                  </div>
                  <div className="component-metrics">
                    <span>
                      Disponibilidad 30 días<strong>{percent(c.uptime_30d, 2)}</strong>
                    </span>
                    <span>
                      Latencia p95<strong>{number(c.latency_p95_ms)} ms</strong>
                    </span>
                  </div>
                  {c.note && <p className="component-note">{c.note}</p>}
                </Card>
              ))}
            </div>
          </>
        )}
      </QueryState>
      <div className="grid-two">
        <Card
          title="Tiempo de respuesta"
          subtitle="Servicios síncronos · percentiles en milisegundos"
          action={
            <Filter
              label="Ventana de latencia"
              value={window}
              onChange={setWindow}
              options={[
                { value: '1h', label: 'Última hora' },
                { value: '24h', label: '24 horas' },
                { value: '7d', label: '7 días' },
              ]}
            />
          }
        >
          <QueryState query={latency}>
            {(d) => (
              <div className="bar-list">
                {d.components.map((c) => (
                  <div className="bar-item" key={c.key}>
                    <div>
                      <span>{c.name}</span>
                      <strong>
                        {number(c.p95_ms)} ms <small>p95</small>
                      </strong>
                    </div>
                    <div className="bar-track">
                      <span
                        style={{
                          width: `${Math.max(1, (c.p95_ms / Math.max(...d.components.map((c) => c.p95_ms), 1)) * 100)}%`,
                        }}
                      />
                    </div>
                    <small>
                      p50: {number(c.p50_ms)} ms · {number(c.sample_count)} muestras
                    </small>
                  </div>
                ))}
              </div>
            )}
          </QueryState>
        </Card>
        <Card title="Procesos críticos" subtitle="Seguimiento de extremo a extremo">
          <QueryState query={processes}>
            {(d) => (
              <div className="process-list">
                {d.processes.map((p) => (
                  <div key={p.key}>
                    <div className="process-title">
                      <ShieldCheck size={20} />
                      <h3>{p.name}</h3>
                      <Badge value={p.status} />
                    </div>
                    <p>{p.chain}</p>
                    <div className="process-stats">
                      <span>
                        Éxito 24 h <strong>{percent(p.success_24h, 2)}</strong>
                      </span>
                      <span>
                        p95 <strong>{number(p.p95_seconds)} s</strong>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </QueryState>
        </Card>
      </div>
      <Card
        title="Incidentes recientes"
        subtitle="Seguimiento de los últimos 30 días"
        action={
          <Filter
            label="Filtrar incidentes por estado"
            value={filter}
            onChange={(v) => {
              setFilter(v)
              setPage(1)
            }}
            options={[
              { value: '', label: 'Todos los estados' },
              ...options(['investigating', 'observing', 'resolved', 'completed']),
            ]}
          />
        }
      >
        <QueryState query={incidents}>
          {(d) => (
            <>
              <DataTable
                caption="Incidentes operativos"
                rows={d.items}
                rowKey={(r) => r.id}
                columns={[
                  {
                    header: 'Incidente',
                    render: (r) => (
                      <div className="cell-primary">
                        <strong>{r.title}</strong>
                        <small>{r.component_key ? label(r.component_key) : 'General'}</small>
                      </div>
                    ),
                  },
                  { header: 'Estado', render: (r) => <Badge value={r.status} /> },
                  { header: 'Inicio', render: (r) => dateTime(r.started_at) },
                  {
                    header: 'Acciones',
                    render: (r) =>
                      can('ops', true) ? (
                        <button className="text-btn" onClick={() => setEdit(r)}>
                          Revisar
                          <ArrowUpRight size={14} />
                        </button>
                      ) : (
                        <span>{r.resolution || r.description}</span>
                      ),
                  },
                ]}
              />
              <Pagination total={d.total} page={page} onChange={setPage} />
            </>
          )}
        </QueryState>
      </Card>
      {edit && (
        <FormDialog
          title={edit === 'new' ? 'Registrar incidente' : 'Actualizar incidente'}
          fields={fields}
          initial={
            edit === 'new'
              ? {
                  severity: 'degraded',
                  started_at: new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
                    .toISOString()
                    .slice(0, 16),
                }
              : { ...edit }
          }
          onClose={() => setEdit(null)}
          onSubmit={async (values) => {
            await saveIncident(values, edit)
            await refresh()
            toast('Incidente guardado correctamente.')
          }}
        />
      )}
    </>
  )
}
