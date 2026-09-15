import { useState } from 'react'
import { ArrowUpRight, AudioLines, BookOpen, CalendarDays, Plus, Send, Trash2 } from 'lucide-react'
import { contentApi } from './api'
import { parseContent, parseNewContent, toLocalDateTime } from './forms'
import type { ContentItem } from '../../api/types'
import { useAuth } from '../../auth/AuthProvider'
import { Collection } from '../../components/Collection'
import { Badge, FormDialog, Modal, PageHeading, useToast } from '../../components/ui'
import type { Field } from '../../components/ui'
import { dateTime, options } from '../../lib/format'
import { useRefresh } from '../../lib/queries'

export default function Content() {
  const { can } = useAuth()
  const [edit, setEdit] = useState<ContentItem | 'new' | null>(null)
  const [preview, setPreview] = useState<ContentItem | null>(null)
  const [action, setAction] = useState<{
    item: ContentItem
    type: 'publish' | 'unpublish' | 'delete'
  } | null>(null)
  const refresh = useRefresh('/content', '/audit-log')
  const toast = useToast()
  const fields: Field[] = [
    ...(edit === 'new'
      ? [
          {
            name: 'type',
            label: 'Tipo',
            type: 'select' as const,
            options: options(['news', 'joke']),
          },
        ]
      : []),
    { name: 'title', label: 'Título', required: true, minLength: 3, maxLength: 160 },
    {
      name: 'body',
      label: 'Contenido',
      type: 'textarea',
      required: true,
      minLength: 10,
      maxLength: 4000,
    },
    { name: 'tags', label: 'Etiquetas', hint: 'Separadas por comas. Máximo 10.' },
    {
      name: 'publish_at',
      label: 'Publicación programada (opcional)',
      type: 'datetime-local',
      hint: 'Deja vacío para guardar como borrador sin programación.',
    },
  ]
  return (
    <>
      <PageHeading
        eyebrow="CONTENIDO QUE ACOMPAÑA"
        title="Contenido"
        description="Prepara noticias e historias para el día a día de las personas mayores."
        action={
          can('content', true) && (
            <button className="btn btn-primary" onClick={() => setEdit('new')}>
              <Plus size={17} />
              Crear contenido
            </button>
          )
        }
      />
      <Collection<ContentItem>
        url="/content/items"
        caption="Contenidos"
        rowKey={(r) => r.id}
        filters={[
          {
            name: 'type',
            label: 'Tipo de contenido',
            options: [{ value: '', label: 'Todos los tipos' }, ...options(['news', 'joke'])],
          },
          {
            name: 'status',
            label: 'Estado de contenido',
            options: [
              { value: '', label: 'Todos los estados' },
              ...options(['draft', 'published', 'archived']),
            ],
          },
        ]}
        columns={[
          {
            header: 'Contenido',
            render: (r) => (
              <div className="cell-icon">
                <span className="resource-icon">
                  <BookOpen size={20} />
                </span>
                <div className="cell-primary">
                  <button className="row-link" onClick={() => setPreview(r)}>
                    {r.title}
                  </button>
                  <small>{r.tags.join(' · ') || 'Sin etiquetas'}</small>
                </div>
              </div>
            ),
          },
          { header: 'Tipo', render: (r) => <Badge value={r.type} /> },
          { header: 'Estado', render: (r) => <Badge value={r.status} /> },
          {
            header: 'Audio',
            render: (r) => (
              <span className="inline-icon">
                <AudioLines size={15} />
                {r.audio_available ? 'Disponible' : 'En preparación'}
              </span>
            ),
          },
          {
            header: 'Actualización',
            render: (r) => (
              <div className="cell-primary">
                <span>{dateTime(r.updated_at, false)}</span>
                <small>{r.created_by_name || 'Equipo'}</small>
              </div>
            ),
          },
          {
            header: 'Acciones',
            render: (r) => (
              <div className="row-actions">
                <button className="text-btn" onClick={() => setPreview(r)}>
                  Ver
                  <ArrowUpRight size={14} />
                </button>
                {can('content', true) && (
                  <button className="text-btn" onClick={() => setEdit(r)}>
                    Editar
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />
      {preview && (
        <Modal title="Vista previa del contenido" onClose={() => setPreview(null)}>
          <div className="modal-body content-preview">
            <Badge value={preview.status} />
            <h3>{preview.title}</h3>
            <p>{preview.body}</p>
            <div className="tags">
              {preview.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            {preview.publish_at && (
              <p className="inline-icon">
                <CalendarDays size={16} />
                Programado: {dateTime(preview.publish_at)}
              </p>
            )}
            {can('content', true) && (
              <div className="preview-actions">
                <button
                  className="btn"
                  onClick={() => {
                    setEdit(preview)
                    setPreview(null)
                  }}
                >
                  Editar contenido
                </button>
                {preview.status === 'published' ? (
                  <button
                    className="btn"
                    onClick={() => {
                      setAction({ item: preview, type: 'unpublish' })
                      setPreview(null)
                    }}
                  >
                    Retirar del feed
                  </button>
                ) : (
                  <>
                    <button
                      className="btn btn-primary"
                      disabled={!preview.audio_available}
                      title={
                        !preview.audio_available
                          ? 'El audio debe estar disponible antes de publicar.'
                          : undefined
                      }
                      onClick={() => {
                        setAction({ item: preview, type: 'publish' })
                        setPreview(null)
                      }}
                    >
                      <Send size={15} />
                      Publicar
                    </button>
                    <button
                      className="btn btn-danger"
                      onClick={() => {
                        setAction({ item: preview, type: 'delete' })
                        setPreview(null)
                      }}
                    >
                      <Trash2 size={15} />
                      Eliminar
                    </button>
                  </>
                )}
              </div>
            )}
            {!preview.audio_available && (
              <p className="card-note">
                La publicación estará disponible cuando el servicio termine de preparar el audio.
              </p>
            )}
          </div>
        </Modal>
      )}
      {edit && (
        <FormDialog
          title={edit === 'new' ? 'Crear contenido' : 'Editar contenido'}
          fields={fields}
          initial={
            edit === 'new'
              ? {}
              : {
                  ...edit,
                  tags: edit.tags.join(', '),
                  publish_at: toLocalDateTime(edit.publish_at),
                }
          }
          onClose={() => setEdit(null)}
          submitLabel={edit === 'new' ? 'Crear borrador' : 'Guardar cambios'}
          onSubmit={async (values) => {
            if (edit === 'new') await contentApi.create(parseNewContent(values))
            else await contentApi.update(edit.id, parseContent(values))
            await refresh()
            toast('Contenido guardado correctamente.')
          }}
        />
      )}
      {action && (
        <FormDialog
          title={
            action.type === 'publish'
              ? 'Publicar contenido'
              : action.type === 'unpublish'
                ? 'Retirar contenido del feed'
                : 'Eliminar contenido'
          }
          description={action.item.title}
          fields={[]}
          extra={
            <p>
              {action.type === 'publish'
                ? 'El contenido quedará disponible en el feed de la aplicación.'
                : action.type === 'unpublish'
                  ? 'El contenido dejará de mostrarse en la aplicación y quedará archivado.'
                  : 'El contenido se eliminará del listado. Esta acción no se puede deshacer desde la consola.'}
            </p>
          }
          submitLabel={
            action.type === 'publish'
              ? 'Publicar'
              : action.type === 'unpublish'
                ? 'Retirar'
                : 'Eliminar'
          }
          onClose={() => setAction(null)}
          onSubmit={async () => {
            await contentApi[action.type](action.item.id)
            await refresh()
            toast('Contenido actualizado correctamente.')
          }}
        />
      )}
    </>
  )
}
