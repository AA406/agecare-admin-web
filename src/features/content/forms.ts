import { choiceField, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'

export interface ContentInput {
  title: string
  body: string
  tags: string[]
  publish_at: string | null
}
export interface NewContentInput extends ContentInput {
  type: 'news' | 'joke'
}

export function parseContent(values: FormValues, now = Date.now()): ContentInput {
  const tags = textField(values, 'tags')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
  if (tags.length > 10) throw new Error('Usa un máximo de 10 etiquetas.')
  const schedule = textField(values, 'publish_at')
  const timestamp = schedule ? new Date(schedule).getTime() : null
  if (timestamp !== null && (!Number.isFinite(timestamp) || timestamp <= now))
    throw new Error('La publicación programada debe tener una fecha futura.')
  return {
    title: textField(values, 'title', 3, 160),
    body: textField(values, 'body', 10, 4000),
    tags,
    publish_at: timestamp === null ? null : new Date(timestamp).toISOString(),
  }
}

export function parseNewContent(values: FormValues): NewContentInput {
  return { ...parseContent(values), type: choiceField(values, 'type', ['news', 'joke']) }
}

export function toLocalDateTime(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
