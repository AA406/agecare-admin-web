import { api } from '../../api/client'
import type { Setting } from '../../api/types'
import type { FormValues } from '../../lib/forms'
import { parseSetting } from './forms'

export const saveSetting = (setting: Setting, values: FormValues) =>
  api.put('/settings/' + encodeURIComponent(setting.key), parseSetting(setting, values))
