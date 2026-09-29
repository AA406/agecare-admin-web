export type FormValues = Record<string, unknown>

// Error de un campo concreto: el mensaje se redacta con la etiqueta visible del formulario
// (FormDialog la resuelve), nunca con el nombre técnico del contrato (`full_name`).
export class FieldError extends Error {
  constructor(
    public field: string,
    private describe: (label: string) => string,
  ) {
    super(describe('este campo'))
    this.name = 'FieldError'
  }
  withLabel(label: string) {
    return this.describe(`«${label}»`)
  }
}

const lengthRule = (min: number, max: number) =>
  max === Infinity
    ? min <= 1
      ? 'es obligatorio'
      : `debe tener al menos ${min} caracteres`
    : min === max
      ? `debe tener ${min} caracteres`
      : min > 0
        ? `debe tener entre ${min} y ${max} caracteres`
        : `debe tener como máximo ${max} caracteres`

export function textField(values: FormValues, key: string, min = 0, max = Infinity): string {
  const value = values[key] ?? ''
  if (typeof value !== 'string') throw new FieldError(key, (l) => `Revisa ${l}: debe ser texto.`)
  const text = value.trim()
  if (text.length < min || text.length > max) {
    const rule = lengthRule(min, max)
    throw new FieldError(key, (l) => `${l.charAt(0).toUpperCase()}${l.slice(1)} ${rule}.`)
  }
  return text
}

export function choiceField<const T extends readonly string[]>(
  values: FormValues,
  key: string,
  choices: T,
): T[number] {
  const value = textField(values, key)
  if (!choices.includes(value))
    throw new FieldError(key, (l) => `Selecciona una opción válida en ${l}.`)
  return value as T[number]
}

export function booleanField(values: FormValues, key: string): boolean {
  const value = values[key] ?? false
  if (typeof value !== 'boolean')
    throw new FieldError(key, (l) => `Revisa ${l}: debe marcarse o desmarcarse.`)
  return value
}

export function numberField(values: FormValues, key: string, min = 0): number | null {
  const value = values[key]
  if (value === '' || value == null) return null
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min)
    throw new FieldError(key, (l) => `Ingresa un número válido en ${l}.`)
  return value
}
