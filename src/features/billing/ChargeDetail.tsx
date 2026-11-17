import { useState } from 'react'
import { billingApi, billingUrls } from './api'
import { parseRefund } from './forms'
import type { BillingChargeDetail, BillingRefund } from '../../api/types'
import { useAuth } from '../../auth/AuthProvider'
import { Badge, DataTable, FormDialog, Modal, QueryState, useToast } from '../../components/ui'
import { currency, dateTime, label } from '../../lib/format'
import { useApi, useRefresh } from '../../lib/queries'

export function ChargeDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const { can } = useAuth()
  const query = useApi<BillingChargeDetail>(billingUrls.charge(id))
  const [refunding, setRefunding] = useState(false)
  const refresh = useRefresh('/billing', '/audit-log', '/metrics')
  const toast = useToast()
  const detail = query.data
  if (refunding && detail)
    return (
      <FormDialog
        title="Reembolsar cobro"
        description={`Orden ${detail.charge.buy_order} · disponible ${currency(detail.refundable_amount)}`}
        fields={[
          {
            name: 'amount',
            label: 'Monto a reembolsar (CLP)',
            type: 'number',
            required: true,
            min: 1,
            max: detail.refundable_amount,
            step: '1',
          },
          {
            name: 'reason',
            label: 'Motivo',
            type: 'textarea',
            required: true,
            minLength: 5,
            maxLength: 500,
            hint: 'Queda registrado en la auditoría. El reembolso no se puede deshacer.',
          },
        ]}
        initial={{ amount: detail.refundable_amount }}
        submitLabel="Reembolsar"
        onClose={() => setRefunding(false)}
        onSubmit={async (values) => {
          await billingApi.refund(id, parseRefund(values, detail.refundable_amount))
          await refresh()
          toast('Reembolso solicitado.')
        }}
      />
    )
  return (
    <Modal title="Cobro" subtitle={detail?.charge.buy_order} onClose={onClose} wide>
      <div className="modal-body">
        <QueryState query={query}>
          {({ charge: c, refunds, refundable_amount }) => (
            <>
              <Badge value={c.status} />
              <dl className="detail-list">
                <dt>Titular</dt>
                <dd>{c.user_email}</dd>
                <dt>Plan y tipo</dt>
                <dd>
                  {label(c.plan_code)} · {label(c.kind)} (intento {c.attempt})
                </dd>
                <dt>Monto</dt>
                <dd>{currency(c.amount)}</dd>
                <dt>Reembolsado</dt>
                <dd>{currency(c.refunded_amount)}</dd>
                <dt>Período cobrado</dt>
                <dd>
                  {dateTime(c.period_start, false)} – {dateTime(c.period_end, false)}
                </dd>
                <dt>Tarjeta</dt>
                <dd>{c.card_last4 ? `Terminada en ${c.card_last4}` : '—'}</dd>
                <dt>Fecha de la transacción</dt>
                <dd>{dateTime(c.transaction_date || c.created_at)}</dd>
                {c.failure_message && (
                  <>
                    <dt>Motivo del rechazo</dt>
                    <dd>{c.failure_message}</dd>
                  </>
                )}
              </dl>
              {refunds.length > 0 && (
                <>
                  <h3>Reembolsos</h3>
                  <DataTable<BillingRefund>
                    caption="Reembolsos del cobro"
                    rows={refunds}
                    rowKey={(r) => r.id}
                    columns={[
                      { header: 'Fecha', render: (r) => dateTime(r.created_at) },
                      { header: 'Monto', render: (r) => currency(r.amount), className: 'numeric' },
                      { header: 'Motivo', render: (r) => r.reason },
                      { header: 'Estado', render: (r) => <Badge value={r.status} /> },
                    ]}
                  />
                </>
              )}
              {can('billing_refunds', true) && refundable_amount > 0 && (
                <div className="row-actions">
                  <button className="btn btn-danger" onClick={() => setRefunding(true)}>
                    Reembolsar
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
