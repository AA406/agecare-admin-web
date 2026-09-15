import type { AppRole } from '../../api/types'

export const DEMO_DATE = '2026-08-28T15:30:00Z'
export const roles: AppRole[] = ['family', 'caregiver', 'elder', 'doctor']
export const featureRows: [string, string, (number | null)[]][] = [
  ['home_status', 'Inicio / semáforo', [92, 88, null, 61]],
  ['alert_center', 'Centro de alertas', [84, 71, null, 33]],
  ['vitals', 'Vitals del wearable', [77, 64, null, 58]],
  ['medications', 'Medicamentos y adherencia', [69, 91, null, 72]],
  ['checkin', 'Check-in diario', [null, 86, null, null]],
  ['logbook', 'Bitácora y observaciones', [48, 83, null, 39]],
  ['chat', 'Chat de coordinación', [62, 55, 47, 12]],
  ['ai_assistant', 'Asistente IA', [41, 18, null, 9]],
  ['photos', 'Fotos compartidas', [58, 22, 66, null]],
  ['entertainment', 'Entretenimiento', [null, null, 54, null]],
  ['music_director', 'Director Musical', [21, null, 38, null]],
  ['documents', 'Documentos médicos', [34, 29, null, 44]],
  ['premium_reports', 'Reportes premium', [9, 13, null, 7]],
  ['marketplace', 'Marketplace', [11, 6, null, null]],
  ['sos', 'SOS', [null, 4, 2, null]],
]
