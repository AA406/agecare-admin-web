import { booleanField, choiceField, FieldError, numberField, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'

export const CANCEL_REASONS = ['admin', 'user_request', 'fraud'] as const

export function parseCancel(values: FormValues) {
  return {
    immediate: booleanField(values, 'immediate'),
    reason: choiceField(values, 'reason', CANCEL_REASONS),
    note: textField(values, 'note', 5, 500),
  }
}

export function parseExtend(values: FormValues) {
  const days = numberField(values, 'days', 1)
  if (days === null || !Number.isInteger(days) || days > 90)
    throw new FieldError('days', (l) => `${l} debe ser un número entero entre 1 y 90.`)
  return { days, reason: textField(values, 'reason', 5, 500) }
}

// El monto se expresa en pesos enteros y no puede superar lo que queda por reembolsar del cobro.
export function parseRefund(values: FormValues, refundable: number) {
  const amount = numberField(values, 'amount', 1)
  if (amount === null || !Number.isInteger(amount) || amount > refundable)
    throw new FieldError(
      'amount',
      (l) => `${l} debe ser un monto entero entre 1 y ${refundable} pesos.`,
    )
  return { amount, reason: textField(values, 'reason', 5, 500) }
}
