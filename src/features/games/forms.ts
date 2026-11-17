import { booleanField, choiceField, FieldError, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'

export const GAME_TYPES = ['game', 'app'] as const
export const GAME_TIERS = ['gratuito', 'dorado', 'platino'] as const

export interface GameInput {
  title: string
  description: string | null
  item_type: (typeof GAME_TYPES)[number]
  category: string
  target_url: string
  min_tier: (typeof GAME_TIERS)[number]
  featured: boolean
}
export interface NewGameInput extends GameInput {
  slug: string
}

// El backend acepta una ruta local del catálogo (/static/juegos/...) o una dirección web. La regla
// de HTTPS para los juegos externos la aplica el servicio, que conoce su propio origen.
function targetField(values: FormValues) {
  const target = textField(values, 'target_url', 1, 500)
  if (/\s/.test(target) || !(target.startsWith('/') || /^https?:\/\//i.test(target)))
    throw new FieldError(
      'target_url',
      (l) => `${l} debe ser una ruta del catálogo (comienza con /) o una dirección https://.`,
    )
  return target
}

export function parseGame(values: FormValues): GameInput {
  return {
    title: textField(values, 'title', 2, 150),
    description: textField(values, 'description', 0, 4000) || null,
    item_type: choiceField(values, 'item_type', GAME_TYPES),
    category: textField(values, 'category', 1, 80),
    target_url: targetField(values),
    min_tier: choiceField(values, 'min_tier', GAME_TIERS),
    featured: booleanField(values, 'featured'),
  }
}

export function parseNewGame(values: FormValues): NewGameInput {
  const slug = textField(values, 'slug', 2, 100)
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug === 'compartido')
    throw new FieldError('slug', (l) => `${l} admite minúsculas, números y guiones entre palabras.`)
  return { ...parseGame(values), slug }
}
