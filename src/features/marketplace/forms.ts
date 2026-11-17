import { choiceField, FieldError, numberField, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'

export interface ProductInput {
  name: string
  category: string
  vendor: string
  price_clp: number | null
  external_url: string
  image_url: string | null
  status?: 'draft' | 'published' | 'archived'
}
export function parseProduct(values: FormValues, editing: boolean): ProductInput {
  const external_url = textField(values, 'external_url', 1)
  try {
    if (new URL(external_url).protocol !== 'https:') throw new Error()
  } catch {
    throw new Error('El enlace al proveedor debe ser una URL HTTPS válida.')
  }
  const price_clp = numberField(values, 'price_clp')
  if (price_clp !== null && !Number.isInteger(price_clp))
    throw new Error('El precio debe ser un número entero de pesos.')
  return {
    name: textField(values, 'name', 3, 160),
    category: textField(values, 'category', 2, 60),
    vendor: textField(values, 'vendor', 2, 120),
    price_clp,
    external_url,
    image_url: textField(values, 'image_url') || null,
    ...(editing
      ? { status: choiceField(values, 'status', ['draft', 'published', 'archived']) }
      : {}),
  }
}

export function parseCaregiverReview(values: FormValues) {
  const status = choiceField(values, 'status', ['pending', 'approved', 'suspended'])
  const reason = textField(values, 'reason', 0, 1000)
  if (status === 'suspended' && reason.length < 10)
    throw new Error('Para suspender, indica un motivo de al menos 10 caracteres.')
  const internal_note = textField(values, 'internal_note', 0, 2000)
  return { status, ...(reason ? { reason } : {}), ...(internal_note ? { internal_note } : {}) }
}

// Rechazar un documento exige un motivo; al aprobar la nota es opcional.
export function parseDocumentReview(values: FormValues, action: 'approve' | 'reject') {
  const note = textField(values, 'note', action === 'reject' ? 5 : 0, 1000)
  return { action, ...(note ? { note } : {}) }
}

export function parseReview(values: FormValues, caregiver_id: string) {
  const rating = numberField(values, 'rating', 1)
  if (rating === null || !Number.isInteger(rating) || rating > 5)
    throw new FieldError('rating', (l) => `${l} debe ser un número entero entre 1 y 5.`)
  const comment = textField(values, 'comment', 0, 1000)
  const job_reference = textField(values, 'job_reference', 0, 120)
  return {
    caregiver_id,
    family_name: textField(values, 'family_name', 2, 120),
    rating,
    ...(comment ? { comment } : {}),
    ...(job_reference ? { job_reference } : {}),
  }
}

// Bono o descuento manual: entero distinto de cero, con una nota que queda en el historial.
export function parsePoints(values: FormValues) {
  const points = values.points
  if (
    typeof points !== 'number' ||
    !Number.isInteger(points) ||
    points === 0 ||
    Math.abs(points) > 1000
  )
    throw new FieldError(
      'points',
      (l) => `${l} debe ser un número entero entre -1000 y 1000, distinto de cero.`,
    )
  return { points, reason: 'manual' as const, note: textField(values, 'note', 5, 300) }
}
