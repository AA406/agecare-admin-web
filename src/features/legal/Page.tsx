import { useState } from 'react'
import { ArrowUpRight, FileText, Plus } from 'lucide-react'
import { legalApi } from './api'
import type { LegalDocument } from '../../api/types'
import {
  Badge,
  Card,
  Empty,
  FormDialog,
  PageHeading,
  QueryState,
  useToast,
} from '../../components/ui'

import { dateTime, label } from '../../lib/format'
import { useApi, useRefresh } from '../../lib/queries'

export default function Legal() {
  const query = useApi<{ documents: LegalDocument[] }>('/legal/documents')
  const [create, setCreate] = useState<LegalDocument | null>(null)
  const [publish, setPublish] = useState<{
    doc: LegalDocument
    draft: LegalDocument['drafts'][number]
  } | null>(null)
  const refresh = useRefresh('/legal', '/audit-log')
  const toast = useToast()
  return (
    <>
      <PageHeading
        eyebrow="TRANSPARENCIA Y CONFIANZA"
        title="Legales y privacidad"
        description="Gestiona las versiones de los documentos que acompañan el uso de AgeCare."
      />
      <QueryState query={query}>
        {(d) => (
          <div className="grid-two">
            {d.documents.map((doc) => (
              <Card
                key={doc.doc_type}
                title={label(doc.doc_type)}
                subtitle="Control de versiones del documento"
                action={
                  <span className="resource-icon">
                    <FileText size={21} />
                  </span>
                }
              >
                {doc.current ? (
                  <div className="legal-current">
                    <div>
                      <span className="eyebrow">VERSIÓN PUBLICADA</span>
                      <strong>{doc.current.semver}</strong>
                    </div>
                    <Badge value="published" />
                    <dl className="detail-list">
                      <dt>Publicación</dt>
                      <dd>{dateTime(doc.current.published_at, false)}</dd>
                      <dt>Vigencia desde</dt>
                      <dd>{dateTime(doc.current.effective_date, false)}</dd>
                      <dt>Nueva aceptación</dt>
                      <dd>{doc.current.requires_reacceptance ? 'Requerida' : 'No requerida'}</dd>
                    </dl>
                  </div>
                ) : (
                  <Empty
                    title="Sin versión publicada"
                    description="Crea la primera versión para comenzar."
                  />
                )}
                <div className="draft-heading">
                  <h3>Borradores</h3>
                  <span>{doc.drafts.length}</span>
                </div>
                {doc.drafts.length ? (
                  <div className="draft-list">
                    {doc.drafts.map((draft) => (
                      <div key={draft.version_id}>
                        <span>
                          <strong>Versión {draft.semver}</strong>
                          <small>
                            {draft.created_by_name || 'Equipo'} ·{' '}
                            {dateTime(draft.updated_at, false)}
                          </small>
                        </span>
                        <button className="text-btn" onClick={() => setPublish({ doc, draft })}>
                          Publicar
                          <ArrowUpRight size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="muted">No hay borradores pendientes.</p>
                )}
                <button className="btn new-version" onClick={() => setCreate(doc)}>
                  <Plus size={16} />
                  Crear nueva versión
                </button>
              </Card>
            ))}
          </div>
        )}
      </QueryState>
      <p className="card-note">
        Esta vista muestra los metadatos de cada versión. Conserva el texto aprobado en la
        documentación del equipo para su revisión.
      </p>
      {create && (
        <FormDialog
          title={`Nueva versión · ${label(create.doc_type)}`}
          description="Los cambios de versión mayor requieren al menos 15 días de aviso antes de su vigencia."
          fields={[
            {
              name: 'semver',
              label: 'Versión',
              pattern: '[0-9]+[.][0-9]+',
              required: true,
              placeholder: '1.1',
              hint: 'Formato mayor.menor. Debe ser superior a la versión publicada.',
            },
            { name: 'effective_date', label: 'Fecha de vigencia', type: 'date', required: true },
            {
              name: 'content_md',
              label: 'Texto del documento (Markdown)',
              type: 'textarea',
              required: true,
              minLength: 100,
              hint: 'Mínimo 100 caracteres. Comprueba el texto antes de guardar.',
            },
            {
              name: 'changelog',
              label: 'Resumen de cambios',
              type: 'textarea',
              required: true,
              minLength: 10,
              maxLength: 2000,
            },
          ]}
          onClose={() => setCreate(null)}
          submitLabel="Crear borrador"
          onSubmit={async (values) => {
            await legalApi.create(create, values)
            await refresh()
            toast('Borrador legal creado correctamente.')
          }}
        />
      )}
      {publish && (
        <FormDialog
          title="Publicar versión legal"
          description={`${label(publish.doc.doc_type)} · Versión ${publish.draft.semver}`}
          fields={[
            {
              name: 'confirmed',
              label: 'He revisado el texto completo y su fecha de vigencia.',
              type: 'checkbox',
              required: true,
            },
          ]}
          extra={
            <p>
              La versión quedará publicada. Un cambio mayor puede exigir que los usuarios vuelvan a
              aceptar el documento.
            </p>
          }
          submitLabel="Publicar versión"
          onClose={() => setPublish(null)}
          onSubmit={async () => {
            await legalApi.publish(publish.draft.version_id)
            await refresh()
            toast('Versión legal publicada correctamente.')
          }}
        />
      )}
    </>
  )
}
