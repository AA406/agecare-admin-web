import { booleanField, choiceField, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'
import type { TicketStatus } from '../../api/types'

const categories = [
  'account_access',
  'wearable_sync',
  'alerts_push',
  'billing_plans',
  'medications',
  'other',
] as const
const priorities = ['low', 'medium', 'high', 'critical'] as const
export interface NewTicketInput {
  subject: string
  user_email: string
  category: (typeof categories)[number]
  priority: (typeof priorities)[number]
  description: string
  confirm_unlinked: boolean
  channel: 'console'
}
export interface TicketUpdateInput {
  status: TicketStatus
  priority: (typeof priorities)[number]
  category: (typeof categories)[number]
  assigned_to: string | null
}
export function parseNewTicket(values: FormValues): NewTicketInput {
  return {
    subject: textField(values, 'subject', 5, 160),
    user_email: textField(values, 'user_email', 3, 254),
    category: choiceField(values, 'category', categories),
    priority: choiceField(values, 'priority', priorities),
    description: textField(values, 'description', 1, 8000),
    confirm_unlinked: booleanField(values, 'confirm_unlinked'),
    channel: 'console',
  }
}
export function parseTicketUpdate(
  values: FormValues,
  allowed: readonly TicketStatus[],
): TicketUpdateInput {
  return {
    status: choiceField(values, 'status', allowed),
    category: choiceField(values, 'category', categories),
    priority: choiceField(values, 'priority', priorities),
    assigned_to: textField(values, 'assigned_to') || null,
  }
}
