import { useMemo, useState } from 'react'
import { ExternalLink, Gamepad2, Plus, Star } from 'lucide-react'
import { GAMES_URL, gamesApi } from './api'
import { GAME_TIERS, GAME_TYPES, parseGame, parseNewGame } from './forms'
import type { GameApp } from '../../api/types'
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
  SearchBox,
  useToast,
} from '../../components/ui'
import type { Field } from '../../components/ui'
import { dateTime, label, options } from '../../lib/format'
import { useApi, useRefresh } from '../../lib/queries'

const PAGE_SIZE = 10

export default function Games() {
  const { can } = useAuth()
  const canWrite = can('games', true)
  const query = useApi<GameApp[]>(GAMES_URL)
  const [search, setSearch] = useState('')
  const [type, setType] = useState('')
  const [state, setState] = useState('')
  const [page, setPage] = useState(1)
  const [edit, setEdit] = useState<GameApp | 'new' | null>(null)
  const [toggle, setToggle] = useState<GameApp | null>(null)
  const refresh = useRefresh('/games-apps', '/audit-log')
  const toast = useToast()
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (query.data || []).filter(
      (g) =>
        (!type || g.item_type === type) &&
        (!state || g.is_active === (state === 'active')) &&
        (!q || `${g.title} ${g.slug} ${g.category}`.toLowerCase().includes(q)),
    )
  }, [query.data, search, type, state])
  const fields: Field[] = [
    { name: 'title', label: 'Título', required: true, minLength: 2, maxLength: 150 },
    ...(edit === 'new'
      ? [
          {
            name: 'slug',
            label: 'Identificador',
            required: true,
            minLength: 2,
            maxLength: 100,
            pattern: '[a-z0-9]+(-[a-z0-9]+)*',
            hint: 'Minúsculas, números y guiones. No se puede cambiar después.',
          },
        ]
      : []),
    { name: 'description', label: 'Descripción', type: 'textarea', maxLength: 4000 },
    { name: 'item_type', label: 'Tipo', type: 'select', options: options([...GAME_TYPES]) },
    { name: 'category', label: 'Categoría', required: true, maxLength: 80 },
    {
      name: 'target_url',
      label: 'Dirección del juego',
      required: true,
      maxLength: 500,
      hint: 'Ruta del catálogo (/static/juegos/…) o dirección externa https://.',
    },
    {
      name: 'min_tier',
      label: 'Plan mínimo',
      type: 'select',
      options: options([...GAME_TIERS]),
    },
    { name: 'featured', label: 'Mostrar como destacado', type: 'checkbox' },
  ]
  return (
    <>
      <PageHeading
        eyebrow="ENTRETENCIÓN Y ESTIMULACIÓN"
        title="Juegos y apps"
        description="Administra el catálogo de juegos y aplicaciones disponibles en AgeCare."
        action={
          canWrite && (
            <button className="btn btn-primary" onClick={() => setEdit('new')}>
              <Plus size={17} />
              Agregar juego
            </button>
          )
        }
      />
      <Card className="list-card">
        <div className="list-toolbar">
          <SearchBox
            value={search}
            onChange={(v) => {
              setSearch(v)
              setPage(1)
            }}
            placeholder="Buscar en juegos…"
          />
          <div className="filters">
            <Filter
              label="Tipo"
              value={type}
              options={[{ value: '', label: 'Todos los tipos' }, ...options([...GAME_TYPES])]}
              onChange={(v) => {
                setType(v)
                setPage(1)
              }}
            />
            <Filter
              label="Estado"
              value={state}
              options={[
                { value: '', label: 'Todos los estados' },
                { value: 'active', label: 'Activos' },
                { value: 'inactive', label: 'Inactivos' },
              ]}
              onChange={(v) => {
                setState(v)
                setPage(1)
              }}
            />
          </div>
        </div>
        <QueryState query={query}>
          {() => (
            <>
              <DataTable<GameApp>
                caption="Juegos y apps"
                rows={rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)}
                rowKey={(r) => r.id}
                columns={[
                  {
                    header: 'Juego',
                    render: (r) => (
                      <div className="cell-icon">
                        <span className="resource-icon">
                          <Gamepad2 size={21} />
                        </span>
                        <div className="cell-primary">
                          <strong>{r.title}</strong>
                          <small>{r.slug}</small>
                        </div>
                      </div>
                    ),
                  },
                  { header: 'Tipo', render: (r) => label(r.item_type) },
                  { header: 'Categoría', render: (r) => r.category },
                  { header: 'Plan mínimo', render: (r) => label(r.min_tier) },
                  {
                    header: 'Destacado',
                    render: (r) =>
                      r.featured ? (
                        <span className="inline-icon">
                          <Star size={14} />
                          Sí
                        </span>
                      ) : (
                        'No'
                      ),
                  },
                  {
                    header: 'Estado',
                    render: (r) => (
                      <Badge
                        value={r.is_active ? 'active' : 'inactive'}
                        text={r.is_active ? 'Activo' : 'Inactivo'}
                      />
                    ),
                  },
                  { header: 'Actualizado', render: (r) => dateTime(r.updated_at, false) },
                  {
                    header: 'Acciones',
                    render: (r) => (
                      <div className="row-actions">
                        {canWrite && (
                          <>
                            <button className="text-btn" onClick={() => setEdit(r)}>
                              Editar
                            </button>
                            <button className="text-btn" onClick={() => setToggle(r)}>
                              {r.is_active ? 'Desactivar' : 'Activar'}
                            </button>
                          </>
                        )}
                        {r.target_url && /^https:\/\//i.test(r.target_url) && (
                          <a
                            className="icon-btn"
                            href={r.target_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Abrir ${r.title}`}
                          >
                            <ExternalLink size={15} />
                          </a>
                        )}
                      </div>
                    ),
                  },
                ]}
              />
              <Pagination total={rows.length} page={page} size={PAGE_SIZE} onChange={setPage} />
            </>
          )}
        </QueryState>
      </Card>
      {edit && (
        <FormDialog
          title={edit === 'new' ? 'Agregar juego o app' : 'Editar juego o app'}
          description={edit === 'new' ? 'Se crea inactivo; actívalo cuando esté listo.' : edit.slug}
          fields={fields}
          initial={
            edit === 'new'
              ? { item_type: 'game', min_tier: 'gratuito' }
              : { ...edit, description: edit.description || '', target_url: edit.target_url || '' }
          }
          onClose={() => setEdit(null)}
          submitLabel={edit === 'new' ? 'Crear juego' : 'Guardar cambios'}
          onSubmit={async (values) => {
            if (edit === 'new') await gamesApi.create(parseNewGame(values))
            else await gamesApi.update(edit.id, parseGame(values))
            await refresh()
            toast('Juego guardado correctamente.')
          }}
        />
      )}
      {toggle && (
        <FormDialog
          title={toggle.is_active ? 'Desactivar juego' : 'Activar juego'}
          description={toggle.title}
          fields={[]}
          extra={
            <p>
              {toggle.is_active
                ? 'El juego dejará de mostrarse en el catálogo de la aplicación.'
                : 'El juego quedará disponible en el catálogo de la aplicación para su plan mínimo.'}
            </p>
          }
          submitLabel={toggle.is_active ? 'Desactivar' : 'Activar'}
          onClose={() => setToggle(null)}
          onSubmit={async () => {
            const updated = await gamesApi.toggle(toggle.id)
            await refresh()
            toast(updated.is_active ? 'Juego activado.' : 'Juego desactivado.')
          }}
        />
      )}
    </>
  )
}
