import { useState } from 'react'
import { ArrowUpRight, CalendarClock, CircleDollarSign, CreditCard, Percent } from 'lucide-react'
import { ChargeDetail } from './ChargeDetail'
import { SubscriptionDetail } from './SubscriptionDetail'
import type { BillingCharge, BillingSubscription, BillingSummary } from '../../api/types'
import { Collection } from '../../components/Collection'
import { Badge, Kpi, PageHeading, QueryState } from '../../components/ui'
import { currency, dateTime, label, number, options, percent } from '../../lib/format'
import { useApi } from '../../lib/queries'

export default function Billing() {
  const summary = useApi<BillingSummary>('/billing/summary')
  const [tab, setTab] = useState<'subscriptions' | 'charges'>('subscriptions')
  const [subscription, setSubscription] = useState<string | null>(null)
  const [charge, setCharge] = useState<string | null>(null)
  return (
    <>
      <PageHeading
        eyebrow="INGRESOS RECURRENTES"
        title="Pagos y suscripciones"
        description="Consulta las suscripciones y los cobros, y opera cancelaciones, extensiones y reembolsos."
      />
      <QueryState query={summary}>
        {(s) => (
          <>
            <div className="kpi-grid kpi-four">
              <Kpi
                title="Ingreso mensual recurrente"
                value={currency(s.mrr)}
                note={`${number(s.subscriptions.active)} suscripciones activas`}
                icon={<CircleDollarSign size={18} />}
              />
              <Kpi
                title="En mora"
                value={number(s.subscriptions.past_due)}
                note={`Pendientes de pago: ${number(s.subscriptions.incomplete)}`}
                icon={<CreditCard size={18} />}
              />
              <Kpi
                title="Aprobación de cobros (30 días)"
                value={percent(s.charges_30d.approval_rate)}
                note={`Ingreso neto ${currency(s.charges_30d.net_revenue)}`}
                icon={<Percent size={18} />}
              />
              <Kpi
                title="Renovaciones próximas (7 días)"
                value={number(s.upcoming_7d.count)}
                note={currency(s.upcoming_7d.amount)}
                icon={<CalendarClock size={18} />}
              />
            </div>
            <p className="card-note">
              Pasarela: {s.gateway === 'fake' ? 'simulador (sin cobros reales)' : s.gateway} ·
              Actualizado {dateTime(s.computed_at)}
              {s.unresolved_charges > 0 && ` · ${s.unresolved_charges} cobros sin confirmar`}
            </p>
          </>
        )}
      </QueryState>
      <div className="page-tabs" role="tablist" aria-label="Facturación">
        <button
          role="tab"
          aria-selected={tab === 'subscriptions'}
          onClick={() => setTab('subscriptions')}
        >
          Suscripciones
        </button>
        <button role="tab" aria-selected={tab === 'charges'} onClick={() => setTab('charges')}>
          Cobros
        </button>
      </div>
      {tab === 'subscriptions' ? (
        <Collection<BillingSubscription>
          key="subscriptions"
          url="/billing/subscriptions"
          caption="Suscripciones"
          rowKey={(r) => r.id}
          filters={[
            {
              name: 'status',
              label: 'Estado de la suscripción',
              options: [
                { value: '', label: 'Todos los estados' },
                ...options(['active', 'past_due', 'incomplete', 'canceled', 'expired']),
              ],
            },
            {
              name: 'plan',
              label: 'Plan',
              options: [
                { value: '', label: 'Todos los planes' },
                ...options(['gold', 'platinum', 'provider']),
              ],
            },
          ]}
          columns={[
            {
              header: 'Titular',
              render: (r) => (
                <div className="cell-primary">
                  <button className="row-link" onClick={() => setSubscription(r.id)}>
                    {r.user_name || r.user_email}
                  </button>
                  <small>{r.user_email}</small>
                </div>
              ),
            },
            { header: 'Plan', render: (r) => r.plan_name },
            { header: 'Precio', render: (r) => currency(r.price_amount), className: 'numeric' },
            { header: 'Estado', render: (r) => <Badge value={r.status} text={r.status_name} /> },
            {
              header: 'Próximo cobro',
              render: (r) =>
                r.cancel_at_period_end
                  ? 'Cancelación programada'
                  : dateTime(r.next_charge_at, false),
            },
            {
              header: 'Acciones',
              render: (r) => (
                <button className="text-btn" onClick={() => setSubscription(r.id)}>
                  Ver detalle
                  <ArrowUpRight size={14} />
                </button>
              ),
            },
          ]}
        />
      ) : (
        <Collection<BillingCharge>
          key="charges"
          url="/billing/charges"
          caption="Cobros"
          rowKey={(r) => r.id}
          filters={[
            {
              name: 'status',
              label: 'Estado del cobro',
              options: [
                { value: '', label: 'Todos los estados' },
                ...options([
                  'authorized',
                  'failed',
                  'pending',
                  'unknown',
                  'refunded',
                  'partially_refunded',
                ]),
              ],
            },
            {
              name: 'kind',
              label: 'Tipo de cobro',
              options: [
                { value: '', label: 'Todos los tipos' },
                ...options(['initial', 'renewal', 'retry', 'manual']),
              ],
            },
          ]}
          columns={[
            {
              header: 'Orden',
              render: (r) => (
                <div className="cell-primary">
                  <button className="row-link" onClick={() => setCharge(r.id)}>
                    {r.buy_order}
                  </button>
                  <small>{r.user_email}</small>
                </div>
              ),
            },
            { header: 'Fecha', render: (r) => dateTime(r.created_at) },
            { header: 'Tipo', render: (r) => label(r.kind) },
            { header: 'Monto', render: (r) => currency(r.amount), className: 'numeric' },
            { header: 'Estado', render: (r) => <Badge value={r.status} /> },
            {
              header: 'Acciones',
              render: (r) => (
                <button className="text-btn" onClick={() => setCharge(r.id)}>
                  Ver detalle
                  <ArrowUpRight size={14} />
                </button>
              ),
            },
          ]}
        />
      )}
      {subscription && (
        <SubscriptionDetail id={subscription} onClose={() => setSubscription(null)} />
      )}
      {charge && <ChargeDetail id={charge} onClose={() => setCharge(null)} />}
    </>
  )
}
