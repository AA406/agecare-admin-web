import { useState } from 'react'
import { ArrowUpRight, History } from 'lucide-react'
import { queryString } from '../../api/client'
import type { AuditEntry, Page } from '../../api/types'
import {
  Card,
  DataTable,
  ErrorNotice,
  Filter,
  Modal,
  PageHeading,
  Pagination,
  QueryState,
} from '../../components/ui'

import { dateTime, options } from '../../lib/format'
import { useApi } from '../../lib/queries'

export default function Audit() {
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [detail, setDetail] = useState<AuditEntry | null>(null)
  const invalid =
    from && to && (to < from || new Date(to).getTime() - new Date(from).getTime() > 90 * 86400000)
  const query = useApi<Page<AuditEntry>>(
    `/audit-log${queryString({ page, page_size: 10, action, date_from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined, date_to: to ? new Date(`${to}T23:59:59`).toISOString() : undefined })}`,
    { enabled: !invalid },
  )
  return (
    <>
      <PageHeading
        eyebrow="TRAZABILIDAD DEL EQUIPO"
        title="Auditoría"
        description="Consulta quién hizo cada cambio y cuándo ocurrió."
      />
      <Card className="list-card">
        <div className="list-toolbar">
          <div className="inline-icon">
            <History size={20} />
            <strong>Registro de actividad</strong>
          </div>
          <div className="filters">
            <Filter
              label="Acción de auditoría"
              value={action}
              onChange={(v) => {
                setAction(v)
                setPage(1)
              }}
              options={[
                { value: '', label: 'Todas las acciones' },
                ...options([
                  'auth.login',
                  'auth.login_failed',
                  'auth.logout',
                  'staff.create',
                  'staff.update',
                  'ticket.update',
                  'ticket.reply',
                  'content.publish',
                  'settings.update',
                  'legal.version_publish',
                ]),
              ]}
            />
            <label className="date-filter">
              Desde
              <input
                type="date"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value)
                  setPage(1)
                }}
              />
            </label>
            <label className="date-filter">
              Hasta
              <input
                type="date"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value)
                  setPage(1)
                }}
              />
            </label>
          </div>
        </div>
        {invalid ? (
          <ErrorNotice error={new Error('Elige un rango de fechas válido de hasta 90 días.')} />
        ) : (
          <QueryState query={query}>
            {(d) => (
              <>
                <DataTable
                  caption="Registro de auditoría"
                  rows={d.items}
                  rowKey={(r) => r.id}
                  columns={[
                    { header: 'Fecha', render: (r) => dateTime(r.created_at) },
                    {
                      header: 'Responsable',
                      render: (r) => (
                        <div className="cell-primary">
                          <strong>
                            {String(
                              r.actor.name || r.actor.full_name || r.actor.email || 'Sistema',
                            )}
                          </strong>
                          <small>{String(r.actor.email || '')}</small>
                        </div>
                      ),
                    },
                    {
                      header: 'Acción',
                      render: (r) => <code className="action-code">{r.action}</code>,
                    },
                    { header: 'Entidad', render: (r) => r.entity_type || '—' },
                    { header: 'Origen', render: (r) => r.ip || '—' },
                    {
                      header: 'Detalle',
                      render: (r) => (
                        <button className="text-btn" onClick={() => setDetail(r)}>
                          Ver cambios
                          <ArrowUpRight size={14} />
                        </button>
                      ),
                    },
                  ]}
                />
                <Pagination total={d.total} page={page} onChange={setPage} />
              </>
            )}
          </QueryState>
        )}
      </Card>
      {detail && (
        <Modal
          title="Detalle de auditoría"
          subtitle={`${detail.action} · ${dateTime(detail.created_at)}`}
          onClose={() => setDetail(null)}
          wide
        >
          <div className="modal-body">
            <dl className="detail-list">
              <dt>Responsable</dt>
              <dd>
                {String(
                  detail.actor.name || detail.actor.full_name || detail.actor.email || 'Sistema',
                )}
              </dd>
              <dt>Entidad</dt>
              <dd>{detail.entity_type || '—'}</dd>
              <dt>Identificador</dt>
              <dd>{detail.entity_id || '—'}</dd>
              <dt>Origen</dt>
              <dd>{detail.ip || '—'}</dd>
            </dl>
            <div className="grid-two audit-diff">
              <div>
                <h3>Antes del cambio</h3>
                <pre>
                  {detail.before
                    ? JSON.stringify(detail.before, null, 2)
                    : 'Sin valor anterior registrado.'}
                </pre>
              </div>
              <div>
                <h3>Después del cambio</h3>
                <pre>
                  {detail.after
                    ? JSON.stringify(detail.after, null, 2)
                    : 'Sin valor posterior registrado.'}
                </pre>
              </div>
            </div>
          </div>
        </Modal>
      )}
    </>
  )
}
