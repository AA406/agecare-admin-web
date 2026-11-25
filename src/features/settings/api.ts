import { api } from '../../api/client'
import type { Setting } from '../../api/types'
import type { FormValues } from '../../lib/forms'
import { parseSetting } from './forms'

export const saveSetting = (setting: Setting, values: FormValues) =>
  api.put<Setting>('/settings/' + encodeURIComponent(setting.key), parseSetting(setting, values))

// OBS-09: justo después de guardar, el servicio puede devolver todavía la versión anterior al volver
// a consultar. Por eso la lista se actualiza con el parámetro que devuelve el PUT, que ya trae el
// valor y la versión nuevos, en lugar de depender de una nueva consulta inmediata.
export function withSavedSetting(
  data: { settings: Setting[] } | undefined,
  saved: Setting,
): { settings: Setting[] } | undefined {
  if (!data) return data
  return { settings: data.settings.map((s) => (s.key === saved.key ? saved : s)) }
}
