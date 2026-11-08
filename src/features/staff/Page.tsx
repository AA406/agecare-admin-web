import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, Plus, ShieldCheck } from 'lucide-react'
import { staffApi } from './api'
import { parseStaffCreate, parseStaffUpdate } from './forms'
import type { Staff as StaffMember } from '../../api/types'
import { useAuth } from '../../auth/AuthProvider'
import { Collection } from '../../components/Collection'
import { Badge, FormDialog, Modal, PageHeading, useToast } from '../../components/ui'
import type { Field } from '../../components/ui'
import { adminRoles, dateTime, initials, label } from '../../lib/format'
import { useRefresh } from '../../lib/queries'
export default function Staff() {
  const { session } = useAuth()
  const [edit, setEdit] = useState<StaffMember | 'new' | null>(null)
  const [detail, setDetail] = useState<StaffMember | null>(null)
  const dialogTrigger = useRef<HTMLButtonElement | null>(null)
  const addButton = useRef<HTMLButtonElement>(null)
  const refresh = useRefresh('/users', '/audit-log')
  const toast = useToast()
  useEffect(() => {
    if (detail || edit || !dialogTrigger.current) return
    const target = dialogTrigger.current.isConnected ? dialogTrigger.current : addButton.current
    dialogTrigger.current = null
    target?.focus()
  }, [detail, edit])

  function openDetail(member: StaffMember, trigger: HTMLButtonElement) {
    dialogTrigger.current = trigger
    setDetail(member)
  }
  const fields: Field[] = [
    { name: 'full_name', label: 'Nombre completo', required: true, minLength: 2, maxLength: 120 },
    ...(edit === 'new'
      ? [
          {
            name: 'email',
            label: 'Correo de trabajo',
            type: 'email' as const,
            required: true,
            hint: 'El dominio debe estar autorizado por el backend.',
          },
        ]
      : []),
    { name: 'role', label: 'Rol de acceso', type: 'select', options: adminRoles },
    ...(edit === 'new'
      ? [{ name: 'require_mfa', label: 'Requerir segundo factor', type: 'checkbox' as const }]
      : edit && edit.id !== session?.admin.id
        ? [{ name: 'is_active', label: 'Cuenta activa', type: 'checkbox' as const }]
        : []),
  ]
  return (
    <>
      <PageHeading
        eyebrow="PERSONAS Y PERMISOS"
        title="Equipo y accesos"
        description="Gestiona al personal autorizado para administrar AgeCare."
        action={
          <button
            ref={addButton}
            className="btn btn-primary"
            onClick={(event) => {
              dialogTrigger.current = event.currentTarget
              setEdit('new')
            }}
          >
            <Plus size={17} />
            Agregar integrante
          </button>
        }
      />
      <div className="info-strip">
        <ShieldCheck size={19} />
        <p>Los permisos se asignan por rol. Cada cambio queda registrado en la auditoría.</p>
      </div>
      <Collection<StaffMember>
        url="/users"
        caption="Equipo"
        rowKey={(r) => r.id}
        filters={[
          {
            name: 'role',
            label: 'Rol del integrante',
            options: [{ value: '', label: 'Todos los roles' }, ...adminRoles],
          },
          {
            name: 'is_active',
            label: 'Estado de la cuenta',
            options: [
              { value: '', label: 'Todas las cuentas' },
              { value: 'true', label: 'Activas' },
              { value: 'false', label: 'Inactivas o pendientes' },
            ],
          },
        ]}
        columns={[
          {
            header: 'Integrante',
            render: (r) => (
              <div className="cell-person">
                <span className="avatar avatar-soft">{initials(r.full_name)}</span>
                <div>
                  <button
                    className="row-link"
                    onClick={(event) => openDetail(r, event.currentTarget)}
                  >
                    {r.full_name}
                    {r.id === session?.admin.id ? ' (tú)' : ''}
                  </button>
                  <small>{r.email}</small>
                </div>
              </div>
            ),
          },
          { header: 'Rol', render: (r) => <Badge value="neutral" text={label(r.role)} /> },
          {
            header: 'Estado',
            render: (r) => (
              <Badge
                value={r.is_active ? 'active' : 'inactive'}
                text={r.is_active ? 'Activa' : 'Inactiva / pendiente'}
              />
            ),
          },
          { header: 'Segundo factor', render: (r) => (r.mfa_enabled ? 'Activado' : 'No activado') },
          { header: 'Último acceso', render: (r) => dateTime(r.last_login_at) },
          {
            header: 'Acciones',
            className: 'col-actions',
            render: (r) => (
              <button className="text-btn" onClick={(event) => openDetail(r, event.currentTarget)}>
                Ver detalle
                <ArrowUpRight size={14} />
              </button>
            ),
          },
        ]}
      />
      {detail && (
        <Modal title="Detalle del integrante" onClose={() => setDetail(null)}>
          <div className="modal-body">
            <div className="cell-person">
              <span className="avatar">{initials(detail.full_name)}</span>
              <div>
                <h3>{detail.full_name}</h3>
                <p>{detail.email}</p>
              </div>
            </div>
            <dl className="detail-list">
              <dt>Rol</dt>
              <dd>{label(detail.role)}</dd>
              <dt>Estado</dt>
              <dd>{detail.is_active ? 'Activa' : 'Inactiva / pendiente de activación'}</dd>
              <dt>Segundo factor</dt>
              <dd>{detail.mfa_enabled ? 'Activado' : 'No activado'}</dd>
              <dt>Creación</dt>
              <dd>{dateTime(detail.created_at)}</dd>
              <dt>Último acceso</dt>
              <dd>{dateTime(detail.last_login_at)}</dd>
            </dl>
            <button
              className="btn btn-primary"
              onClick={() => {
                setEdit(detail)
                setDetail(null)
              }}
            >
              Editar integrante
            </button>
          </div>
        </Modal>
      )}
      {edit && (
        <FormDialog
          title={edit === 'new' ? 'Agregar integrante al equipo' : 'Editar integrante'}
          description={
            edit === 'new'
              ? 'La cuenta se crea pendiente de activación. La entrega de invitaciones depende del servicio de correo del backend.'
              : edit.email
          }
          fields={fields}
          initial={edit === 'new' ? { role: 'support', require_mfa: true } : { ...edit }}
          onClose={() => setEdit(null)}
          submitLabel={edit === 'new' ? 'Crear integrante' : 'Guardar cambios'}
          onSubmit={async (values) => {
            if (edit === 'new') await staffApi.create(parseStaffCreate(values))
            else {
              const ownAccount = edit.id === session?.admin.id
              await staffApi.update(edit.id, parseStaffUpdate(values, ownAccount))
              if (ownAccount) await staffApi.refreshOwnProfile()
            }
            await refresh()
            toast(
              edit === 'new'
                ? 'Integrante creado; pendiente de activación.'
                : 'Datos del integrante actualizados.',
            )
          }}
        />
      )}
    </>
  )
}
