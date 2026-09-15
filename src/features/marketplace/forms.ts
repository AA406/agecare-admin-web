import { choiceField, numberField, textField } from '../../lib/forms'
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
