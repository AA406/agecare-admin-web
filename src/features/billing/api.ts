import { api } from '../../api/client'
import type { BillingCharge, BillingRefund, BillingSubscription } from '../../api/types'
import type { parseCancel, parseExtend, parseRefund } from './forms'

const subscription = (id: string) => '/billing/subscriptions/' + encodeURIComponent(id)
const charge = (id: string) => '/billing/charges/' + encodeURIComponent(id)

export const billingUrls = { subscription, charge }

export const billingApi = {
  cancel: (id: string, input: ReturnType<typeof parseCancel>) =>
    api.post<BillingSubscription>(subscription(id) + '/cancel', input),
  extend: (id: string, input: ReturnType<typeof parseExtend>) =>
    api.post<BillingSubscription>(subscription(id) + '/extend', input),
  retryCharge: (id: string) => api.post<BillingCharge>(subscription(id) + '/retry-charge'),
  refund: (id: string, input: ReturnType<typeof parseRefund>) =>
    api.post<BillingRefund>(charge(id) + '/refunds', input),
}
