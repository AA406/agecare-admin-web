import type { Setting } from '../../api/types'
import type { Field } from '../../components/ui/FormDialog'
import { FieldError, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'
export const settingFieldNames: Record<string, string> = {
  marketplace_enabled: 'Marketplace habilitado',
  music_director_enabled: 'Director Musical habilitado',
  explicit_cancellation: 'Contabilizar cancelación explícita',
  inactivity_days: 'Días de inactividad',
  // OBS-10: la API del equipo backend usa inactive_days en la definición de bajas.
  inactive_days: 'Días de inactividad',
  p95_ms: 'Latencia p95 máxima (ms)',
  error_rate: 'Tasa máxima de errores (0 a 1)',
  gold: 'Dorado (CLP)',
  platinum: 'Platino (CLP)',
  provider: 'Proveedor (CLP)',
}

export function buildSettingForm(edit: Setting | null) {
  const initial: Record<string, unknown> = {}
  const fields: Field[] = []
  if (edit) {
    const object =
      edit.schema.type === 'object' &&
      edit.value !== null &&
      typeof edit.value === 'object' &&
      !Array.isArray(edit.value)
    const props = object
      ? ((edit.schema.properties || {}) as Record<string, Record<string, unknown>>)
      : { value: edit.schema }
    const values = object ? (edit.value as Record<string, unknown>) : { value: edit.value }
    Object.entries(props).forEach(([name, schema]) => {
      const value = values[name]
      const complex = ['object', 'array'].includes(String(schema.type))
      initial[name] = complex ? JSON.stringify(value, null, 2) : value
      fields.push({
        name,
        label: settingFieldNames[name] || name.replace(/_/g, ' '),
        type: Array.isArray(schema.enum)
          ? 'select'
          : schema.type === 'boolean'
            ? 'checkbox'
            : ['number', 'integer'].includes(String(schema.type))
              ? 'number'
              : complex
                ? 'textarea'
                : 'text',
        required:
          schema.type !== 'boolean' &&
          (object ? (edit.schema.required as string[] | undefined)?.includes(name) : true),
        min: schema.minimum as number | undefined,
        max: schema.maximum as number | undefined,
        step: schema.type === 'integer' ? '1' : 'any',
        options: Array.isArray(schema.enum)
          ? schema.enum.map((v) => ({ value: String(v), label: String(v) }))
          : undefined,
        hint: complex
          ? 'Ingresa un valor JSON válido con la estructura existente.'
          : typeof schema.description === 'string'
            ? schema.description
            : undefined,
      })
    })
    if (object && !Object.keys(props).length) {
      initial.value = JSON.stringify(edit.value, null, 2)
      fields.push({
        name: 'value',
        label: 'Valor del parámetro (JSON)',
        type: 'textarea',
        required: true,
      })
    }
    fields.push({
      name: 'change_note',
      label: 'Motivo del cambio',
      type: 'textarea',
      required: true,
      minLength: 5,
      maxLength: 500,
      hint: 'Se guarda en la auditoría junto a tu cuenta.',
    })
  }
  return { initial, fields }
}

export function parseSetting(edit: Setting, values: FormValues) {
  const isObject = edit.schema.type === 'object'
  const props = isObject
    ? ((edit.schema.properties || {}) as Record<string, Record<string, unknown>>)
    : { value: edit.schema }
  const output: Record<string, unknown> = {}
  for (const [name, schema] of Object.entries(props)) {
    const value = values[name]
    if (['object', 'array'].includes(String(schema.type))) {
      try {
        output[name] = JSON.parse(String(value))
      } catch {
        throw new FieldError(name, (l) => `El valor de ${l} no es un JSON válido.`)
      }
    } else if (schema.type === 'number' || schema.type === 'integer') output[name] = Number(value)
    else output[name] = value
  }
  let value: unknown = isObject ? output : output.value
  if (isObject && !Object.keys(props).length) {
    try {
      value = JSON.parse(String(values.value))
    } catch {
      throw new Error('Ingresa un JSON válido.')
    }
  }
  return { value, version: edit.version, change_note: textField(values, 'change_note', 5, 500) }
}
