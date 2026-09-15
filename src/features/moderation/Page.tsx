import { useState } from 'react'
import { ArrowUpRight, ShieldCheck } from 'lucide-react'
import { decideModeration } from './api'
import type { ModerationItem } from '../../api/types'
import { Collection } from '../../components/Collection'
import { Badge, FormDialog, Modal, PageHeading, useToast } from '../../components/ui'
import { dateTime, label, options } from '../../lib/format'
import { useRefresh } from '../../lib/queries'
export default function Moderation() {
  const [detail, setDetail] = useState<ModerationItem | null>(null)
  const [action, setAction] = useState<{ item: ModerationItem; kind: 'approve' | 'reject' } | null>(
    null,
  )
  const refresh = useRefresh('/moderation', '/audit-log')
  const toast = useToast()
  return (
    <>
      <PageHeading
        eyebrow="UNA COMUNIDAD CONFIABLE"
        title="Moderación"
        description="Revisa los contenidos reportados y los perfiles pendientes de aprobación."
      />
      <div className="info-strip">
        <ShieldCheck size={19} />
        <p>
          Revisa el contenido y su contexto antes de decidir. La decisión queda asociada a tu
          cuenta.
        </p>
      </div>
      <Collection<ModerationItem>
        url="/moderation/queue"
        caption="Cola de moderación"
        searchable={false}
        rowKey={(r) => r.id}
        filters={[
          {
            name: 'status',
            label: 'Estado de moderación',
            initial: 'pending',
            options: options(['pending', 'approved', 'rejected']),
          },
          {
            name: 'type',
            label: 'Tipo de elemento',
            options: [
              { value: '', label: 'Todos los tipos' },
              ...options(['review', 'caregiver_profile', 'photo', 'chat_message']),
            ],
          },
        ]}
        columns={[
          {
            header: 'Elemento',
            render: (r) => (
              <div className="cell-primary">
                <strong>{String(r.content.title || label(r.type))}</strong>
                <small>{String(r.author.name || r.author.full_name || 'Usuario')}</small>
              </div>
            ),
          },
          { header: 'Tipo', render: (r) => label(r.type) },
          { header: 'Motivo del reporte', render: (r) => r.report_reason || 'Revisión preventiva' },
          { header: 'Estado', render: (r) => <Badge value={r.status} /> },
          { header: 'Recibido', render: (r) => dateTime(r.created_at) },
          {
            header: 'Acciones',
            render: (r) => (
              <button className="text-btn" onClick={() => setDetail(r)}>
                Revisar
                <ArrowUpRight size={14} />
              </button>
            ),
          },
        ]}
      />
      {detail && (
        <Modal
          title="Revisión de contenido"
          subtitle={label(detail.type)}
          onClose={() => setDetail(null)}
        >
          <div className="modal-body">
            <Badge value={detail.status} />
            <dl className="detail-list">
              <dt>Autor</dt>
              <dd>{String(detail.author.name || detail.author.full_name || 'Usuario')}</dd>
              <dt>Motivo</dt>
              <dd>{detail.report_reason || 'Revisión preventiva'}</dd>
              <dt>Recibido</dt>
              <dd>{dateTime(detail.created_at)}</dd>
            </dl>
            <div className="moderation-content">
              {Object.entries(detail.content).map(([key, value]) => (
                <div key={key}>
                  <strong>
                    {(
                      {
                        title: 'Título',
                        text: 'Texto',
                        body: 'Contenido',
                        rating: 'Valoración',
                        image_url: 'Imagen',
                        url: 'Enlace',
                      } as Record<string, string>
                    )[key] || key}
                  </strong>
                  {typeof value === 'string' && /^https:\/\//i.test(value) ? (
                    <a href={value} target="_blank" rel="noopener noreferrer">
                      Abrir recurso
                      <ArrowUpRight size={14} />
                    </a>
                  ) : (
                    <p>
                      {typeof value === 'object' ? JSON.stringify(value, null, 2) : String(value)}
                    </p>
                  )}
                </div>
              ))}
            </div>
            {detail.status === 'pending' ? (
              <div className="preview-actions">
                <button
                  className="btn btn-danger"
                  onClick={() => {
                    setAction({ item: detail, kind: 'reject' })
                    setDetail(null)
                  }}
                >
                  Rechazar
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    setAction({ item: detail, kind: 'approve' })
                    setDetail(null)
                  }}
                >
                  Aprobar contenido
                </button>
              </div>
            ) : (
              <p>
                Decisión de {detail.decided_by_name || 'Equipo'} · {dateTime(detail.decided_at)}
              </p>
            )}
          </div>
        </Modal>
      )}
      {action && (
        <FormDialog
          title={action.kind === 'approve' ? 'Aprobar contenido' : 'Rechazar contenido'}
          description="La decisión quedará registrada y no se puede revertir desde esta pantalla."
          fields={[
            ...(action.kind === 'reject'
              ? [
                  {
                    name: 'reason_code',
                    label: 'Motivo del rechazo',
                    type: 'select' as const,
                    options: options(['offensive', 'spam', 'privacy', 'off_topic', 'other']),
                  },
                ]
              : []),
            {
              name: 'note',
              label: 'Nota de revisión',
              type: 'textarea',
              maxLength: 1000,
              hint: 'Obligatoria si el motivo seleccionado es Otros.',
            },
          ]}
          submitLabel={action.kind === 'approve' ? 'Confirmar aprobación' : 'Confirmar rechazo'}
          onClose={() => setAction(null)}
          onSubmit={async (values) => {
            await decideModeration(action.item.id, action.kind, values)
            await refresh()
            toast('Decisión de moderación registrada.')
          }}
        />
      )}
    </>
  )
}
