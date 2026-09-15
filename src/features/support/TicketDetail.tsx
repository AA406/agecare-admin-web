import { useState } from 'react'
import type { FormEvent } from 'react'

import { LockKeyhole, Send } from 'lucide-react'
import { supportApi } from './api'
import { parseTicketUpdate } from './forms'
import type { Page, Reply, Staff, Ticket } from '../../api/types'
import { useAuth } from '../../auth/AuthProvider'
import {
  Badge,
  Empty,
  ErrorNotice,
  FormDialog,
  Modal,
  Pagination,
  QueryState,
  useToast,
} from '../../components/ui'

import { useApi, useRefresh } from '../../lib/queries'
import { categories, dateTime, label, options, priorities } from '../../lib/format'
import { ticketTransitions } from '../../lib/permissions'
export function TicketDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const detail = useApi<Ticket>(`/support/tickets/${id}`)
  const [replyPage, setReplyPage] = useState(1)
  const replies = useApi<Page<Reply>>(
    `/support/tickets/${id}/replies?page=${replyPage}&page_size=10`,
  )
  const { can, session } = useAuth()
  const staff = useApi<Page<Staff>>('/users?is_active=true&page_size=100', {
    enabled: can('staff'),
  })
  const [editing, setEditing] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown>(null)
  const refresh = useRefresh('/support', '/audit-log')
  const toast = useToast()
  async function reply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const body = String(data.get('body') || '').trim()
    if (!body) {
      setError(new Error('Escribe una respuesta antes de enviarla.'))
      return
    }
    setPending(true)
    setError(null)
    try {
      await supportApi.reply(id, {
        body,
        internal: data.get('internal') === 'on',
      })
      form.reset()
      await refresh()
      toast('Respuesta guardada correctamente.')
    } catch (e) {
      setError(e)
    } finally {
      setPending(false)
    }
  }
  const ticket = detail.data
  const assignees = [
    { value: '', label: 'Sin asignar' },
    ...(staff.data?.items || []).map((s) => ({ value: s.id, label: s.full_name })),
  ]
  if (session && !assignees.some((s) => s.value === session.admin.id))
    assignees.push({ value: session.admin.id, label: `${session.admin.full_name} (yo)` })
  if (ticket?.assigned_to && !assignees.some((s) => s.value === ticket.assigned_to!.admin_id))
    assignees.push({ value: ticket.assigned_to.admin_id, label: ticket.assigned_to.name })
  return (
    <Modal
      title={ticket ? `Ticket #${ticket.number}` : 'Detalle del ticket'}
      onClose={onClose}
      wide
      busy={pending}
    >
      <div className="modal-body">
        <QueryState query={detail}>
          {(t) => (
            <>
              <div className="ticket-heading">
                <div>
                  <h3>{t.subject}</h3>
                  <p>
                    {t.requester.name} · {t.requester.email}
                  </p>
                </div>
                <Badge value={t.status} />
              </div>
              <div className="ticket-metadata">
                <span>
                  Prioridad <strong>{label(t.priority)}</strong>
                </span>
                <span>
                  Categoría <strong>{label(t.category)}</strong>
                </span>
                <span>
                  Asignado a <strong>{t.assigned_to?.name || 'Sin asignar'}</strong>
                </span>
                <span>
                  Canal <strong>{label(t.channel)}</strong>
                </span>
              </div>
              <p className="ticket-description">{t.description}</p>
              <p className="muted">
                Creado el {dateTime(t.created_at)} · Actualizado el {dateTime(t.updated_at)}
              </p>
              {can('support', true) && (
                <button className="btn btn-small" onClick={() => setEditing(true)}>
                  Editar estado y asignación
                </button>
              )}
              <div className="conversation-heading">
                <h3>Conversación</h3>
                <span>Notas y respuestas del ticket</span>
              </div>
              <QueryState query={replies}>
                {(r) =>
                  r.items.length ? (
                    <>
                      <div className="conversation">
                        {r.items.map((message) => (
                          <article
                            className={`message ${message.internal ? 'message-internal' : ''}`}
                            key={message.id}
                          >
                            <header>
                              <strong>{message.author_name}</strong>
                              {message.internal && (
                                <span>
                                  <LockKeyhole size={12} />
                                  Nota interna
                                </span>
                              )}
                              <time>{dateTime(message.created_at)}</time>
                            </header>
                            <p>{message.body}</p>
                          </article>
                        ))}
                      </div>
                      <Pagination total={r.total} page={replyPage} onChange={setReplyPage} />
                    </>
                  ) : (
                    <Empty
                      title="Aún no hay respuestas"
                      description="La conversación aparecerá aquí."
                    />
                  )
                }
              </QueryState>
              {can('support', true) && t.status !== 'closed' && (
                <form
                  className="reply-form"
                  onSubmit={(e) => {
                    void reply(e)
                  }}
                >
                  {error != null && <ErrorNotice error={error} />}
                  <label htmlFor="reply-body">Agregar una respuesta</label>
                  <textarea
                    id="reply-body"
                    name="body"
                    rows={4}
                    maxLength={8000}
                    required
                    disabled={pending}
                    placeholder="Escribe el seguimiento de esta solicitud…"
                  />
                  <div>
                    <label className="checkbox-label">
                      <input type="checkbox" name="internal" defaultChecked disabled={pending} />
                      Nota interna (solo equipo)
                    </label>
                    <button className="btn btn-primary" disabled={pending}>
                      <Send size={15} />
                      {pending ? 'Guardando…' : 'Guardar respuesta'}
                    </button>
                  </div>
                </form>
              )}
              {t.status === 'closed' && (
                <p className="card-note">
                  Este ticket está cerrado. Para continuar la atención, crea uno nuevo.
                </p>
              )}
            </>
          )}
        </QueryState>
      </div>
      {editing && ticket && (
        <FormDialog
          title={`Editar ticket #${ticket.number}`}
          fields={[
            {
              name: 'status',
              label: 'Estado',
              type: 'select',
              options: options([ticket.status, ...ticketTransitions[ticket.status]]),
            },
            { name: 'priority', label: 'Prioridad', type: 'select', options: priorities },
            { name: 'category', label: 'Categoría', type: 'select', options: categories },
            { name: 'assigned_to', label: 'Asignar a', type: 'select', options: assignees },
          ]}
          initial={{ ...ticket, assigned_to: ticket.assigned_to?.admin_id || '' }}
          onClose={() => setEditing(false)}
          onSubmit={async (values) => {
            await supportApi.update(
              id,
              parseTicketUpdate(values, [ticket.status, ...ticketTransitions[ticket.status]]),
            )
            await refresh()
            toast('Ticket actualizado correctamente.')
          }}
        />
      )}
    </Modal>
  )
}
