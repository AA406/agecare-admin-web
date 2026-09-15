import { ArrowUpRight, Headphones, Plus } from 'lucide-react'
import { supportApi } from './api'
import { parseNewTicket } from './forms'
import { useSupportTickets } from './hooks'

import { useAuth } from '../../auth/AuthProvider'
import {
  Badge,
  Card,
  DataTable,
  Filter,
  FormDialog,
  Kpi,
  PageHeading,
  Pagination,
  QueryState,
  SearchBox,
  useToast,
} from '../../components/ui'
import type { Field } from '../../components/ui'
import { useRefresh } from '../../lib/queries'
import {
  categories,
  dateTime,
  initials,
  label,
  number,
  priorities,
  statuses,
} from '../../lib/format'

export default function Support() {
  const { can } = useAuth()
  const {
    search,
    create,
    setCreate,
    detail,
    setDetail,
    page,
    status,
    priority,
    order,
    tickets,
    summary,
    update,
  } = useSupportTickets()
  const toast = useToast()
  const refresh = useRefresh('/support', '/audit-log')
  const fields: Field[] = [
    { name: 'subject', label: 'Asunto', required: true, minLength: 5, maxLength: 160 },
    { name: 'user_email', label: 'Correo del usuario', type: 'email', required: true },
    { name: 'category', label: 'Categoría', type: 'select', options: categories },
    { name: 'priority', label: 'Prioridad', type: 'select', options: priorities },
    {
      name: 'description',
      label: 'Descripción',
      type: 'textarea',
      required: true,
      maxLength: 8000,
    },
    {
      name: 'confirm_unlinked',
      label: 'Crear sin vincular si el usuario no está registrado',
      type: 'checkbox',
      hint: 'Úsalo solo después de verificar el correo del solicitante.',
    },
  ]
  return (
    <>
      <PageHeading
        eyebrow="ACOMPAÑAMIENTO Y ATENCIÓN"
        title="Tickets de soporte"
        description="Cada solicitud es una oportunidad para cuidar mejor."
        action={
          can('support', true) && (
            <button className="btn btn-primary" onClick={() => setCreate(true)}>
              <Plus size={17} />
              Nuevo ticket
            </button>
          )
        }
      />
      <QueryState query={summary}>
        {(d) => (
          <div className="kpi-grid kpi-four">
            <Kpi
              title="Abiertos"
              value={number(d.open)}
              note="Pendientes de atención"
              icon={<Headphones size={17} />}
            />
            <Kpi title="En curso" value={number(d.in_progress)} note="El equipo está trabajando" />
            <Kpi
              title="Esperando al usuario"
              value={number(d.waiting_user)}
              note="A la espera de respuesta"
            />
            <Kpi
              title="Resueltos en 30 días"
              value={number(d.resolved_30d)}
              note="Solicitudes atendidas"
            />
          </div>
        )}
      </QueryState>
      <Card className="list-card">
        <div className="list-toolbar">
          <SearchBox
            value={search}
            placeholder="Buscar por asunto, número o correo…"
            onChange={(v) => {
              update('q', v)
            }}
          />
          <div className="filters">
            <Filter
              label="Estado del ticket"
              value={status}
              onChange={(v) => update('status', v)}
              options={[{ value: '', label: 'Todos los estados' }, ...statuses]}
            />
            <Filter
              label="Prioridad del ticket"
              value={priority}
              onChange={(v) => update('priority', v)}
              options={[{ value: '', label: 'Todas las prioridades' }, ...priorities]}
            />
            <Filter
              label="Orden de tickets"
              value={order}
              onChange={(v) => update('order', v)}
              options={[
                { value: '-created_at', label: 'Más recientes' },
                { value: 'created_at', label: 'Más antiguos' },
              ]}
            />
          </div>
        </div>
        <QueryState query={tickets}>
          {(d) => (
            <>
              <DataTable
                caption="Tickets de soporte"
                rows={d.items}
                rowKey={(t) => t.id}
                columns={[
                  {
                    header: 'Solicitud',
                    render: (t) => (
                      <div className="cell-primary">
                        <button className="row-link" onClick={() => setDetail(t.id)}>
                          {t.subject}
                        </button>
                        <small>
                          #{t.number} · {label(t.category)}
                        </small>
                      </div>
                    ),
                  },
                  {
                    header: 'Solicitante',
                    render: (t) => (
                      <div className="cell-person">
                        <span className="avatar avatar-small avatar-soft">
                          {initials(t.requester.name)}
                        </span>
                        <div>
                          <strong>{t.requester.name}</strong>
                          <small>
                            {t.requester.role ? label(t.requester.role) : t.requester.email}
                          </small>
                        </div>
                      </div>
                    ),
                  },
                  { header: 'Prioridad', render: (t) => <Badge value={t.priority} /> },
                  { header: 'Estado', render: (t) => <Badge value={t.status} /> },
                  {
                    header: 'Asignado a',
                    render: (t) =>
                      t.assigned_to?.name || <span className="muted">Sin asignar</span>,
                  },
                  { header: 'Creado', render: (t) => dateTime(t.created_at, false) },
                  {
                    header: 'Detalle',
                    render: (t) => (
                      <button
                        className="icon-btn"
                        aria-label={`Abrir ticket ${t.number}`}
                        onClick={() => setDetail(t.id)}
                      >
                        <ArrowUpRight size={17} />
                      </button>
                    ),
                  },
                ]}
              />
              <Pagination total={d.total} page={page} onChange={(p) => update('page', String(p))} />
            </>
          )}
        </QueryState>
      </Card>
      {create && (
        <FormDialog
          title="Nuevo ticket de soporte"
          description="Registra una solicitud recibida por el equipo."
          fields={fields}
          initial={{ priority: 'medium' }}
          onClose={() => setCreate(false)}
          submitLabel="Crear ticket"
          onSubmit={async (values) => {
            await supportApi.create(parseNewTicket(values))
            await refresh()
            toast('Ticket creado correctamente.')
          }}
        />
      )}
      {detail && <TicketDetail id={detail} onClose={() => setDetail(null)} />}
    </>
  )
}

import { TicketDetail } from './TicketDetail'
