import { api } from '../../api/client'
import type { Incident } from '../../api/types'
import { booleanField, choiceField, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'

export function parseNewIncident(values: FormValues, now = Date.now()) {
  const is_maintenance = booleanField(values, 'is_maintenance')
  const started = new Date(textField(values, 'started_at', 1))
  if (!Number.isFinite(started.getTime())) throw new Error('Ingresa una fecha de inicio válida.')
  if (!is_maintenance && started.getTime() > now)
    throw new Error('La fecha no puede ser futura salvo para mantenimientos.')
  return {
    title: textField(values, 'title', 5, 160),
    component_key: textField(values, 'component_key') || null,
    severity: choiceField(values, 'severity', ['degraded', 'outage']),
    description: textField(values, 'description', 1, 4000),
    started_at: started.toISOString(),
    is_maintenance,
  }
}
export function parseIncidentUpdate(values: FormValues, maintenance: boolean) {
  const status = choiceField(
    values,
    'status',
    maintenance
      ? (['observing', 'completed', 'resolved'] as const)
      : (['investigating', 'observing', 'resolved'] as const),
  )
  const resolution = textField(values, 'resolution', 0, 2000)
  if (['resolved', 'completed'].includes(status) && !resolution)
    throw new Error('Describe la resolución antes de cerrar el incidente.')
  return {
    status,
    description: textField(values, 'description', 1, 4000),
    resolution: resolution || null,
  }
}
export function saveIncident(values: FormValues, incident: Incident | 'new') {
  return incident === 'new'
    ? api.post<Incident>('/ops/incidents', parseNewIncident(values))
    : api.patch<Incident>(
        '/ops/incidents/' + encodeURIComponent(incident.id),
        parseIncidentUpdate(values, incident.is_maintenance),
      )
}
