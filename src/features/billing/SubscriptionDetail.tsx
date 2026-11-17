import { useState } from 'react'
import { billingApi, billingUrls } from './api'
import { CANCEL_REASONS, parseCancel, parseExtend } from './forms'
import type { BillingCharge, BillingSubscriptionDetail } from '../../api/types'
import { useAuth } from '../../auth/AuthProvider'
import { Badge, DataTable, FormDialog, Modal, QueryState, useToast } from '../../components/ui'
import { currency, dateTime, label, options } from '../../lib/format'
import { useApi, useRefresh } from '../../lib/queries'

type Action = 'cancel' | 'extend' | 'retry'

export function SubscriptionDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { can } = useAuth()
  const query = useApi<BillingSubscriptionDetail>(billingUrls.subscription(id))
  const [action, setAction] = useState<Action | null>(null)
  const refresh = useRefresh('/billing', '/audit-log', '/metrics')
  const toast = useToast()
  const sub = query.data?.subscription
  const ended = sub ? ['canceled', 'expired'].includes(sub.status) : true
  if (action && sub)
    return action === 'cancel' ? (
      <FormDialog
        title="Cancelar suscripción"
        description={sub.user_email}
        fields={[
          {
            name: 'reason',
            label: 'Motivo',
            type: 'select',
            options: options([...CANCEL_REASONS]),
          },
          {
            name: 'note',
            label: 'Detalle',
            type: 'textarea',
            required: true,
            minLength: 5,
            maxLength: 500,
            hint: 'Queda registrado en la auditoría.',
          },
          {
            name: 'immediate',
            label: 'Cancelar de inmediato (sin esperar el fin del período pagado)',
            type: 'checkbox',
          },
        ]}
        initial={{ reason: 'admin' }}
        submitLabel="Cancelar suscripción"
        onClose={() => setAction(null)}
        onSubmit={async (values) => {
          const updated = await billingApi.cancel(sub.id, parseCancel(values))
          await refresh()
          toast(
            updated.status === 'canceled'
              ? 'Suscripción cancelada.'
              : 'Cancelación programada para el fin del período.',
          )
        }}
      />
    ) : action === 'extend' ? (
      <FormDialog
        title="Extender período sin cobro"
        description={sub.user_email}
        fields={[
          {
            name: 'days',
            label: 'Días de extensión',
            type: 'number',
            required: true,
            min: 1,
            max: 90,
            step: '1',
          },
          {
            name: 'reason',
            label: 'Motivo',
            type: 'textarea',
            required: true,
            minLength: 5,
            maxLength: 500,
          },
        ]}
        submitLabel="Extender período"
        onClose={() => setAction(null)}
        onSubmit={async (values) => {
          await billingApi.extend(sub.id, parseExtend(values))
          await refresh()
          toast('Período extendido.')
        }}
      />
    ) : (
      <FormDialog
        title="Reintentar cobro"
        description={sub.user_email}
        fields={[]}
        extra={
          <p>
            Se intentará cobrar ahora {currency(sub.price_amount)} a la tarjeta inscrita. El
            resultado queda en el historial de cobros.
          </p>
        }
        submitLabel="Reintentar cobro"
        onClose={() => setAction(null)}
        onSubmit={async () => {
          const charge = await billingApi.retryCharge(sub.id)
          await refresh()
          toast(`Cobro ${label(charge.status).toLowerCase()}.`)
        }}
      />
    )
  return (
    <Modal title="Suscripción" subtitle={sub?.user_email} onClose={onClose} wide>
      <div className="modal-body">
        <QueryState query={query}>
          {({ subscription: s, charges, events }) => (
            <>
              <Badge value={s.status} text={s.status_name} />
              <dl className="detail-list">
                <dt>Titular</dt>
                <dd>{s.user_name || s.user_email}</dd>
                <dt>Plan</dt>
                <dd>
                  {s.plan_name} · {currency(s.price_amount)}
                </dd>
                <dt>Período actual</dt>
                <dd>
                  {dateTime(s.current_period_start, false)} –{' '}
                  {dateTime(s.current_period_end, false)}
                </dd>
                <dt>Próximo cobro</dt>
                <dd>
                  {s.cancel_at_period_end
                    ? 'Sin renovación: cancelación programada'
                    : dateTime(s.next_charge_at)}
                </dd>
                <dt>Medio de pago</dt>
                <dd>
                  {s.payment_method?.card_last4
                    ? `${s.payment_method.card_type || 'Tarjeta'} terminada en ${s.payment_method.card_last4}`
                    : 'Sin tarjeta inscrita'}
                </dd>
                {s.cancel_reason && (
                  <>
                    <dt>Motivo de cancelación</dt>
                    <dd>
                      {label(s.cancel_reason)}
                      {s.cancel_note ? ` · ${s.cancel_note}` : ''}
                    </dd>
                  </>
                )}
              </dl>
              <h3>Cobros</h3>
              <DataTable<BillingCharge>
                caption="Cobros de la suscripción"
                rows={charges}
                rowKey={(c) => c.id}
                columns={[
                  { header: 'Fecha', render: (c) => dateTime(c.created_at) },
                  { header: 'Tipo', render: (c) => label(c.kind) },
                  { header: 'Monto', render: (c) => currency(c.amount), className: 'numeric' },
                  { header: 'Estado', render: (c) => <Badge value={c.status} /> },
                ]}
              />
              <p className="card-note">
                {events.length
                  ? `Último evento: ${events[0].type} · ${dateTime(events[0].created_at)}`
                  : 'Sin eventos registrados.'}
              </p>
              {can('billing', true) && !ended && (
                <div className="row-actions">
                  {s.status === 'past_due' && (
                    <button className="btn btn-primary" onClick={() => setAction('retry')}>
                      Reintentar cobro
                    </button>
                  )}
                  <button className="btn" onClick={() => setAction('extend')}>
                    Extender período
                  </button>
                  <button className="btn btn-danger" onClick={() => setAction('cancel')}>
                    Cancelar suscripción
                  </button>
                </div>
              )}
            </>
          )}
        </QueryState>
      </div>
    </Modal>
  )
}
