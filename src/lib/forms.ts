export type FormValues = Record<string, unknown>

export function textField(values: FormValues, key: string, min = 0, max = Infinity): string {
  const value = values[key] ?? ''
  if (typeof value !== 'string') throw new Error(`El campo ${key} debe contener texto.`)
  const text = value.trim()
  if (text.length < min || text.length > max)
    throw new Error(`Revisa la longitud del campo ${key}.`)
  return text
}

export function choiceField<const T extends readonly string[]>(
  values: FormValues,
  key: string,
  choices: T,
): T[number] {
  const value = textField(values, key)
  if (!choices.includes(value)) throw new Error(`Selecciona una opción válida para ${key}.`)
  return value as T[number]
}

export function booleanField(values: FormValues, key: string): boolean {
  const value = values[key] ?? false
  if (typeof value !== 'boolean') throw new Error(`El campo ${key} debe ser una opción de sí o no.`)
  return value
}

export function numberField(values: FormValues, key: string, min = 0): number | null {
  const value = values[key]
  if (value === '' || value == null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min)
    throw new Error(`Ingresa un número válido para ${key}.`)
  return value
}
