import { api } from '../../api/client'
import type { LegalDocument } from '../../api/types'
import { textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'

export function parseLegalVersion(values: FormValues, document: LegalDocument, now = new Date()) {
  const semver = textField(values, 'semver', 1)
  if (!/^\d+\.\d+$/.test(semver)) throw new Error('La versión debe tener formato mayor.menor.')
  const effective_date = textField(values, 'effective_date', 10, 10)
  const target = new Date(effective_date + 'T12:00:00')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(effective_date) || !Number.isFinite(target.getTime()))
    throw new Error('Ingresa una fecha de vigencia válida.')
  const major = Number(semver.split('.')[0])
  const currentMajor = Number(document.current?.semver.split('.')[0] || 0)
  const majorChange = !document.current || major > currentMajor
  const earliest = new Date(now)
  earliest.setHours(0, 0, 0, 0)
  if (majorChange) earliest.setDate(earliest.getDate() + 15)
  if (target < earliest)
    throw new Error(
      majorChange
        ? 'Un cambio mayor exige al menos 15 días de aviso.'
        : 'La vigencia no puede estar en el pasado.',
    )
  return {
    semver,
    effective_date,
    content_md: textField(values, 'content_md', 100),
    changelog: textField(values, 'changelog', 10, 2000),
  }
}
export const legalApi = {
  create: (document: LegalDocument, values: FormValues) =>
    api.post(
      '/legal/documents/' + encodeURIComponent(document.doc_type) + '/versions',
      parseLegalVersion(values, document),
    ),
  publish: (id: string) => api.post('/legal/versions/' + encodeURIComponent(id) + '/publish'),
}
