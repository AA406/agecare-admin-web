import { useState } from 'react'
import { ExternalLink, Star } from 'lucide-react'
import { marketplaceApi, marketplaceUrls } from './api'
import { parseDocumentReview, parsePoints, parseReview } from './forms'
import type {
  CaregiverDetail as Detail,
  CaregiverDocument,
  CaregiverReview,
  Page,
} from '../../api/types'
import { useAuth } from '../../auth/AuthProvider'
import { Badge, DataTable, FormDialog, Modal, QueryState, useToast } from '../../components/ui'
import { dateTime, label, number } from '../../lib/format'
import { useApi, useRefresh } from '../../lib/queries'

type Action =
  | { type: 'document'; document: CaregiverDocument; decision: 'approve' | 'reject' }
  | { type: 'review' }
  | { type: 'points' }
  | { type: 'archive'; review: CaregiverReview }
  | { type: 'delete'; review: CaregiverReview }

const needsReview = (d: CaregiverDocument) => d.status === 'pending' || d.pending_file_url !== null
const isWebLink = (url: string) => /^https?:\/\//i.test(url)

export function CaregiverDetail({
  id,
  name,
  onClose,
  onReviewProfile,
}: {
  id: string
  name: string
  onClose: () => void
  onReviewProfile: (caregiver: Detail) => void
}) {
  const { can } = useAuth()
  const canWrite = can('marketplace', true)
  const detail = useApi<Detail>(marketplaceUrls.caregiver(id))
  const reviews = useApi<Page<CaregiverReview>>(marketplaceUrls.reviews(id) + '?page_size=25')
  const [action, setAction] = useState<Action | null>(null)
  const refresh = useRefresh('/marketplace', '/audit-log')
  const toast = useToast()
  const done = async (message: string) => {
    await refresh()
    toast(message)
  }
  if (action?.type === 'document')
    return (
      <FormDialog
        title={action.decision === 'approve' ? 'Aprobar documento' : 'Rechazar documento'}
        description={`${label(action.document.doc_type)} · ${name}`}
        fields={[
          {
            name: 'note',
            label: action.decision === 'approve' ? 'Nota (opcional)' : 'Motivo del rechazo',
            type: 'textarea',
            required: action.decision === 'reject',
            minLength: action.decision === 'reject' ? 5 : undefined,
            maxLength: 1000,
          },
        ]}
        submitLabel={action.decision === 'approve' ? 'Aprobar' : 'Rechazar'}
        onClose={() => setAction(null)}
        onSubmit={async (values) => {
          await marketplaceApi.reviewDocument(
            id,
            action.document.doc_type,
            parseDocumentReview(values, action.decision),
          )
          await done('Documento revisado.')
        }}
      />
    )
  if (action?.type === 'review')
    return (
      <FormDialog
        title="Registrar reseña"
        description={name}
        fields={[
          {
            name: 'family_name',
            label: 'Familia que califica',
            required: true,
            minLength: 2,
            maxLength: 120,
          },
          {
            name: 'rating',
            label: 'Calificación (1 a 5)',
            type: 'number',
            required: true,
            min: 1,
            max: 5,
            step: '1',
            hint: 'Las reseñas de 4 y 5 suman un bono; las de 1 y 2 descuentan puntos.',
          },
          { name: 'comment', label: 'Comentario', type: 'textarea', maxLength: 1000 },
          { name: 'job_reference', label: 'Referencia del trabajo', maxLength: 120 },
        ]}
        submitLabel="Registrar reseña"
        onClose={() => setAction(null)}
        onSubmit={async (values) => {
          const created = await marketplaceApi.createReview(parseReview(values, id))
          await done(`Reseña registrada: ${created.points_awarded} puntos.`)
        }}
      />
    )
  if (action?.type === 'points')
    return (
      <FormDialog
        title="Otorgar o descontar puntos"
        description={name}
        fields={[
          {
            name: 'points',
            label: 'Puntos',
            type: 'number',
            required: true,
            min: -1000,
            max: 1000,
            step: '1',
            hint: 'Usa un número negativo para descontar.',
          },
          {
            name: 'note',
            label: 'Motivo',
            type: 'textarea',
            required: true,
            minLength: 5,
            maxLength: 300,
          },
        ]}
        submitLabel="Guardar puntos"
        onClose={() => setAction(null)}
        onSubmit={async (values) => {
          const result = await marketplaceApi.awardPoints(id, parsePoints(values))
          await done(`Puntos actualizados: total ${result.total_points}.`)
        }}
      />
    )
  if (action?.type === 'archive' || action?.type === 'delete') {
    const archived = action.review.archived_at !== null
    const remove = action.type === 'delete'
    return (
      <FormDialog
        title={remove ? 'Eliminar reseña' : archived ? 'Restaurar reseña' : 'Archivar reseña'}
        description={`${action.review.family_name} · ${action.review.rating} de 5`}
        fields={[]}
        extra={
          <p>
            {remove
              ? 'La reseña se elimina junto con los puntos que otorgó o descontó. Esta acción no se puede deshacer.'
              : archived
                ? 'La reseña volverá a contar para la valoración y los puntos.'
                : 'La reseña deja de contar para la valoración y los puntos. Se puede restaurar.'}
          </p>
        }
        submitLabel={remove ? 'Eliminar' : archived ? 'Restaurar' : 'Archivar'}
        onClose={() => setAction(null)}
        onSubmit={async () => {
          if (remove) await marketplaceApi.deleteReview(action.review.id)
          else await marketplaceApi.archiveReview(action.review.id, !archived)
          await done(remove ? 'Reseña eliminada.' : 'Reseña actualizada.')
        }}
      />
    )
  }
  return (
    <Modal title={name} subtitle="Perfil de cuidadora" onClose={onClose} wide>
      <div className="modal-body">
        <QueryState query={detail}>
          {(c) => (
            <>
              <Badge value={c.status} />
              <dl className="detail-list">
                <dt>Correo</dt>
                <dd>{c.email}</dd>
                <dt>Zona</dt>
                <dd>{c.zone}</dd>
                <dt>Especialidades</dt>
                <dd>{c.specialties.join(', ') || '—'}</dd>
                <dt>Idiomas</dt>
                <dd>{c.languages.join(', ') || '—'}</dd>
                <dt>Valoración</dt>
                <dd>
                  {c.rating_avg == null
                    ? 'Sin reseñas'
                    : `${number(c.rating_avg)} · ${c.reviews_count} reseñas`}
                </dd>
                <dt>Documentos requeridos</dt>
                <dd>
                  {c.certifications_verified
                    ? 'Cédula y antecedentes aprobados'
                    : c.documents.length
                      ? 'Incompletos'
                      : 'Sin documentos cargados'}
                  {c.pending_documents > 0 && ` · ${c.pending_documents} por revisar`}
                </dd>
                <dt>Solicitud</dt>
                <dd>{dateTime(c.submitted_at)}</dd>
                <dt>Revisado por</dt>
                <dd>{c.reviewed_by_name || 'Pendiente'}</dd>
                {c.internal_note && (
                  <>
                    <dt>Nota interna</dt>
                    <dd>{c.internal_note}</dd>
                  </>
                )}
              </dl>
              <h3>Documentos</h3>
              <DataTable<CaregiverDocument>
                caption="Documentos de la cuidadora"
                empty={<p className="card-note">La cuidadora aún no ha subido documentos.</p>}
                rows={c.documents}
                rowKey={(d) => d.doc_type}
                columns={[
                  {
                    header: 'Documento',
                    render: (d) => (
                      <div className="cell-primary">
                        <strong>{label(d.doc_type)}</strong>
                        <small>{d.pending_filename || d.original_filename}</small>
                      </div>
                    ),
                  },
                  { header: 'Recibido', render: (d) => dateTime(d.uploaded_at, false) },
                  {
                    header: 'Estado',
                    render: (d) =>
                      d.pending_file_url ? (
                        <Badge value="pending" text="Cambio pendiente" />
                      ) : (
                        <Badge value={d.status} />
                      ),
                  },
                  {
                    header: 'Acciones',
                    render: (d) => {
                      const file = d.pending_file_url || d.file_url
                      return (
                        <div className="row-actions">
                          {isWebLink(file) && (
                            <a
                              className="icon-btn"
                              href={file}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`Abrir ${label(d.doc_type)}`}
                            >
                              <ExternalLink size={15} />
                            </a>
                          )}
                          {canWrite && needsReview(d) && (
                            <>
                              <button
                                className="text-btn"
                                onClick={() =>
                                  setAction({ type: 'document', document: d, decision: 'approve' })
                                }
                              >
                                Aprobar
                              </button>
                              <button
                                className="text-btn"
                                onClick={() =>
                                  setAction({ type: 'document', document: d, decision: 'reject' })
                                }
                              >
                                Rechazar
                              </button>
                            </>
                          )}
                        </div>
                      )
                    },
                  },
                ]}
              />
              <h3>Reseñas</h3>
              <QueryState query={reviews}>
                {(page) => (
                  <DataTable<CaregiverReview>
                    caption="Reseñas de la cuidadora"
                    empty={<p className="card-note">Sin reseñas registradas una por una.</p>}
                    rows={page.items}
                    rowKey={(r) => r.id}
                    columns={[
                      {
                        header: 'Familia',
                        render: (r) => (
                          <div className="cell-primary">
                            <strong>{r.family_name}</strong>
                            <small>{r.comment || 'Sin comentario'}</small>
                          </div>
                        ),
                      },
                      {
                        header: 'Calificación',
                        render: (r) => (
                          <span className="inline-icon">
                            <Star size={14} />
                            {r.rating} de 5
                          </span>
                        ),
                      },
                      {
                        header: 'Puntos',
                        render: (r) => number(r.points_awarded),
                        className: 'numeric',
                      },
                      {
                        header: 'Estado',
                        render: (r) =>
                          r.archived_at ? (
                            <Badge value="archived" />
                          ) : (
                            <Badge value="published" text="Vigente" />
                          ),
                      },
                      ...(canWrite
                        ? [
                            {
                              header: 'Acciones',
                              render: (r: CaregiverReview) => (
                                <div className="row-actions">
                                  <button
                                    className="text-btn"
                                    onClick={() => setAction({ type: 'archive', review: r })}
                                  >
                                    {r.archived_at ? 'Restaurar' : 'Archivar'}
                                  </button>
                                  <button
                                    className="text-btn"
                                    onClick={() => setAction({ type: 'delete', review: r })}
                                  >
                                    Eliminar
                                  </button>
                                </div>
                              ),
                            },
                          ]
                        : []),
                    ]}
                  />
                )}
              </QueryState>
              {canWrite && (
                <div className="row-actions">
                  <button className="btn btn-primary" onClick={() => onReviewProfile(c)}>
                    Actualizar revisión
                  </button>
                  {c.status === 'approved' && (
                    <>
                      <button className="btn" onClick={() => setAction({ type: 'review' })}>
                        Registrar reseña
                      </button>
                      <button className="btn" onClick={() => setAction({ type: 'points' })}>
                        Otorgar puntos
                      </button>
                    </>
                  )}
                </div>
              )}
            </>
          )}
        </QueryState>
      </div>
    </Modal>
  )
}
