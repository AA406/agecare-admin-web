import { useState } from 'react'
import { ArrowUpRight, ExternalLink, Package, Plus, Star, Trophy } from 'lucide-react'
import { marketplaceApi } from './api'
import { CaregiverDetail } from './CaregiverDetail'
import { parseProduct, parseCaregiverReview } from './forms'
import type { Caregiver, CaregiverRanking, Product } from '../../api/types'
import { useAuth } from '../../auth/AuthProvider'
import { Collection } from '../../components/Collection'
import { Badge, FormDialog, PageHeading, useToast } from '../../components/ui'
import type { Field } from '../../components/ui'
import { currency, dateTime, initials, label, number, options } from '../../lib/format'
import { useRefresh } from '../../lib/queries'
export default function Marketplace() {
  const { can } = useAuth()
  const [tab, setTab] = useState('caregivers')
  const [product, setProduct] = useState<Product | 'new' | null>(null)
  const [caregiver, setCaregiver] = useState<Caregiver | null>(null)
  const [preview, setPreview] = useState<{ id: string; name: string } | null>(null)
  const open = (r: { caregiver_id: string; name: string }) =>
    setPreview({ id: r.caregiver_id, name: r.name })
  const refresh = useRefresh('/marketplace', '/audit-log')
  const toast = useToast()
  const fields: Field[] = [
    { name: 'name', label: 'Nombre del artículo', required: true, minLength: 3, maxLength: 160 },
    { name: 'category', label: 'Categoría', required: true, minLength: 2, maxLength: 60 },
    { name: 'vendor', label: 'Proveedor', required: true, minLength: 2, maxLength: 120 },
    { name: 'price_clp', label: 'Precio de referencia (CLP)', type: 'number', min: 0, step: '1' },
    {
      name: 'external_url',
      label: 'Enlace al proveedor',
      type: 'url',
      required: true,
      pattern: 'https://.*',
      hint: 'Debe comenzar con https://. El marketplace funciona como vitrina.',
    },
    { name: 'image_url', label: 'URL de imagen (opcional)', type: 'url' },
    ...(product !== 'new'
      ? [
          {
            name: 'status',
            label: 'Estado',
            type: 'select' as const,
            options: options(['draft', 'published', 'archived']),
          },
        ]
      : []),
  ]
  return (
    <>
      <PageHeading
        eyebrow="RED DE APOYO"
        title="Marketplace"
        description="Administra los perfiles de cuidado y el catálogo de artículos de apoyo."
        action={
          can('marketplace', true) &&
          tab === 'products' && (
            <button className="btn btn-primary" onClick={() => setProduct('new')}>
              <Plus size={17} />
              Agregar artículo
            </button>
          )
        }
      />
      <div className="page-tabs" role="tablist" aria-label="Catálogos">
        <button
          role="tab"
          aria-selected={tab === 'caregivers'}
          onClick={() => setTab('caregivers')}
        >
          Perfiles de cuidadoras
        </button>
        <button role="tab" aria-selected={tab === 'ranking'} onClick={() => setTab('ranking')}>
          Ranking de fidelización
        </button>
        <button role="tab" aria-selected={tab === 'products'} onClick={() => setTab('products')}>
          Artículos de apoyo
        </button>
      </div>
      {tab === 'caregivers' ? (
        <Collection<Caregiver>
          key="caregivers"
          url="/marketplace/caregivers"
          caption="Cuidadoras"
          rowKey={(r) => r.caregiver_id}
          filters={[
            {
              name: 'status',
              label: 'Estado del perfil',
              options: [
                { value: '', label: 'Todos los estados' },
                ...options(['pending', 'approved', 'suspended']),
              ],
            },
          ]}
          columns={[
            {
              header: 'Cuidadora',
              render: (r) => (
                <div className="cell-person">
                  <span className="avatar avatar-coral">{initials(r.name)}</span>
                  <div>
                    <button className="row-link" onClick={() => open(r)}>
                      {r.name}
                    </button>
                    <small>{r.zone}</small>
                  </div>
                </div>
              ),
            },
            { header: 'Especialidades', render: (r) => <span>{r.specialties.join(', ')}</span> },
            {
              header: 'Certificaciones',
              render: (r) => number(r.certifications_count),
              className: 'numeric',
            },
            {
              header: 'Valoración',
              render: (r) => (
                <span className="inline-icon">
                  <Star size={14} />
                  {r.rating_avg == null
                    ? 'Sin reseñas'
                    : `${number(r.rating_avg)} (${r.reviews_count})`}
                </span>
              ),
            },
            { header: 'Estado', render: (r) => <Badge value={r.status} /> },
            {
              header: 'Acciones',
              render: (r) => (
                <button className="text-btn" onClick={() => open(r)}>
                  Revisar
                  <ArrowUpRight size={14} />
                </button>
              ),
            },
          ]}
        />
      ) : tab === 'ranking' ? (
        <Collection<CaregiverRanking>
          key="ranking"
          url="/marketplace/caregivers/ranking"
          caption="Ranking de fidelización"
          rowKey={(r) => r.caregiver_id}
          searchable={false}
          columns={[
            { header: 'Posición', render: (r) => `${r.rank}.º`, className: 'numeric' },
            {
              header: 'Cuidadora',
              render: (r) => (
                <div className="cell-person">
                  <span className="avatar avatar-coral">{initials(r.name)}</span>
                  <div>
                    <button className="row-link" onClick={() => open(r)}>
                      {r.name}
                    </button>
                    <small>{r.zone}</small>
                  </div>
                </div>
              ),
            },
            {
              header: 'Puntos',
              render: (r) => (
                <span className="inline-icon">
                  <Trophy size={14} />
                  {number(r.points)}
                </span>
              ),
            },
            {
              header: 'Valoración',
              render: (r) =>
                r.rating_avg == null
                  ? 'Sin reseñas'
                  : `${number(r.rating_avg)} (${r.reviews_count})`,
            },
            {
              header: 'Acciones',
              render: (r) => (
                <button className="text-btn" onClick={() => open(r)}>
                  Ver perfil
                  <ArrowUpRight size={14} />
                </button>
              ),
            },
          ]}
        />
      ) : (
        <Collection<Product>
          key="products"
          url="/marketplace/products"
          caption="Artículos"
          rowKey={(r) => r.id}
          filters={[
            {
              name: 'status',
              label: 'Estado del artículo',
              options: [
                { value: '', label: 'Todos los estados' },
                ...options(['draft', 'published', 'archived']),
              ],
            },
          ]}
          columns={[
            {
              header: 'Artículo',
              render: (r) => (
                <div className="cell-icon">
                  <span className="resource-icon">
                    <Package size={21} />
                  </span>
                  <div className="cell-primary">
                    <strong>{r.name}</strong>
                    <small>{r.vendor}</small>
                  </div>
                </div>
              ),
            },
            { header: 'Categoría', render: (r) => r.category },
            { header: 'Precio CLP', render: (r) => currency(r.price_clp), className: 'numeric' },
            { header: 'Estado', render: (r) => <Badge value={r.status} /> },
            { header: 'Actualizado', render: (r) => dateTime(r.updated_at, false) },
            {
              header: 'Acciones',
              render: (r) => (
                <div className="row-actions">
                  {can('marketplace', true) && (
                    <button className="text-btn" onClick={() => setProduct(r)}>
                      Editar
                    </button>
                  )}
                  {/^https:\/\//i.test(r.external_url) && (
                    <a
                      className="icon-btn"
                      href={r.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Ver ${r.name} en el proveedor`}
                    >
                      <ExternalLink size={15} />
                    </a>
                  )}
                </div>
              ),
            },
          ]}
        />
      )}
      {preview && (
        <CaregiverDetail
          id={preview.id}
          name={preview.name}
          onClose={() => setPreview(null)}
          onReviewProfile={(detail) => {
            setCaregiver(detail)
            setPreview(null)
          }}
        />
      )}
      {caregiver && (
        <FormDialog
          title="Revisar perfil de cuidadora"
          description={caregiver.name}
          fields={[
            {
              name: 'status',
              label: 'Estado',
              type: 'select',
              options: options(['pending', 'approved', 'suspended']),
            },
            {
              name: 'reason',
              label: 'Motivo de suspensión',
              type: 'textarea',
              minLength: 10,
              maxLength: 1000,
              hint: 'Obligatorio al suspender el perfil.',
            },
            {
              name: 'internal_note',
              label: 'Agregar o reemplazar nota interna',
              type: 'textarea',
              maxLength: 2000,
              hint: 'El listado de la API no devuelve la nota existente. Déjalo vacío para conservarla.',
            },
          ]}
          initial={{ status: caregiver.status }}
          onClose={() => setCaregiver(null)}
          onSubmit={async (values) => {
            await marketplaceApi.reviewCaregiver(
              caregiver.caregiver_id,
              parseCaregiverReview(values),
            )
            await refresh()
            toast(`Perfil actualizado: ${label(String(values.status))}.`)
          }}
        />
      )}
      {product && (
        <FormDialog
          title={product === 'new' ? 'Agregar artículo' : 'Editar artículo'}
          fields={fields}
          initial={product === 'new' ? {} : { ...product }}
          onClose={() => setProduct(null)}
          submitLabel={product === 'new' ? 'Crear borrador' : 'Guardar cambios'}
          onSubmit={async (values) => {
            const input = parseProduct(values, product !== 'new')
            if (product === 'new') await marketplaceApi.createProduct(input)
            else await marketplaceApi.updateProduct(product.id, input)
            await refresh()
            toast('Artículo guardado correctamente.')
          }}
        />
      )}
    </>
  )
}
