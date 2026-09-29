import { expect, it } from 'vitest'
import { parseContent } from '../features/content/forms'
import { parseNewTicket, parseTicketUpdate } from '../features/support/forms'
import { parseProduct, parseCaregiverReview } from '../features/marketplace/forms'
import { parseStaffUpdate, parseStaffCreate } from '../features/staff/forms'
import { parseIncidentUpdate } from '../features/operations/api'
import { rejectReasons } from '../lib/format'
import { FieldError, textField } from '../lib/forms'

// Campo rechazado por una validación, o null si no se lanzó un FieldError.
const rejectedField = (run: () => unknown) => {
  try {
    run()
  } catch (error) {
    return error instanceof FieldError ? error.field : null
  }
  return null
}

const content = {
  title: 'Noticia de prueba',
  body: 'Contenido suficiente para la noticia.',
  tags: 'salud, cuidado',
  publish_at: '',
}
it('sends only allowed content fields and converts optional scheduling', () => {
  expect(parseContent({ ...content, role: 'admin' })).toEqual({
    title: content.title,
    body: content.body,
    tags: ['salud', 'cuidado'],
    publish_at: null,
  })
})
it.each(['invalid-date', '2020-01-01T10:00'])(
  'rejects an invalid or past schedule: %s',
  (publish_at) => {
    expect(() => parseContent({ ...content, publish_at }, Date.parse('2026-09-13'))).toThrow(
      /fecha futura/,
    )
  },
)
it('rejects an unsupported ticket priority before sending', () => {
  expect(
    rejectedField(() =>
      parseNewTicket({
        subject: 'Ticket prueba',
        user_email: 'test@example.com',
        category: 'other',
        priority: 'unknown',
        description: 'Prueba',
      }),
    ),
  ).toBe('priority')
})
it('rejects reopening a closed ticket and normalizes unassigned tickets', () => {
  const values = { status: 'open', category: 'other', priority: 'low', assigned_to: '' }
  expect(rejectedField(() => parseTicketUpdate(values, ['closed']))).toBe('status')
  expect(parseTicketUpdate({ ...values, status: 'closed' }, ['closed']).assigned_to).toBeNull()
})
it('rejects unsafe provider links and invalid prices', () => {
  const product = {
    name: 'Artículo',
    category: 'Apoyo',
    vendor: 'Proveedor',
    external_url: 'https://example.com',
    price_clp: 1000,
  }
  expect(() => parseProduct({ ...product, external_url: 'javascript:alert(1)' }, false)).toThrow(
    /HTTPS/,
  )
  expect(() => parseProduct({ ...product, price_clp: Infinity }, false)).toThrow(/número/)
  expect(() => parseProduct({ ...product, price_clp: 100.5 }, false)).toThrow(/entero/)
})
it('does not erase an existing caregiver note when the new note is empty', () => {
  expect(parseCaregiverReview({ status: 'approved', internal_note: '' })).toEqual({
    status: 'approved',
  })
})
it('only accepts valid incident transitions and requires a resolution to close', () => {
  const update = { description: 'Descripción', resolution: '' }
  const incident = { status: 'investigating', is_maintenance: false }
  expect(parseIncidentUpdate({ ...update, status: 'observing' }, incident).status).toBe('observing')
  expect(parseIncidentUpdate({ ...update, status: 'investigating' }, incident).status).toBe(
    'investigating',
  )
  expect(
    rejectedField(() => parseIncidentUpdate({ ...update, status: 'completed' }, incident)),
  ).toBe('status')
  expect(() => parseIncidentUpdate({ ...update, status: 'resolved' }, incident)).toThrow(
    /resolución/,
  )
  const maintenance = { status: 'observing', is_maintenance: true }
  expect(
    rejectedField(() => parseIncidentUpdate({ ...update, status: 'resolved' }, maintenance)),
  ).toBe('status')
  expect(
    parseIncidentUpdate({ ...update, status: 'completed', resolution: 'Listo' }, maintenance)
      .status,
  ).toBe('completed')
})
it('describes validation errors without technical field names (OBS-01)', () => {
  let error: unknown
  try {
    textField({ full_name: 'A ' }, 'full_name', 2, 120)
  } catch (e) {
    error = e
  }
  expect(error).toBeInstanceOf(FieldError)
  const fieldError = error as FieldError
  expect(fieldError.field).toBe('full_name')
  expect(fieldError.message).not.toMatch(/full_name/)
  expect(fieldError.withLabel('Nombre completo')).toBe(
    '«Nombre completo» debe tener entre 2 y 120 caracteres.',
  )
})
it('names the moderation reject reasons without reusing the legal document label', () => {
  expect(rejectReasons.map((r) => r.value)).toEqual([
    'offensive',
    'spam',
    'privacy',
    'off_topic',
    'other',
  ])
  expect(rejectReasons.find((r) => r.value === 'privacy')?.label).toBe(
    'Privacidad o datos personales',
  )
})
it('omits self-deactivation and always requests MFA when creating administrators', () => {
  expect(
    parseStaffUpdate({ full_name: 'Nombre ejemplo', role: 'admin', is_active: false }, true),
  ).not.toHaveProperty('is_active')
  expect(
    parseStaffCreate({
      full_name: 'Nombre ejemplo',
      email: 'test@example.com',
      role: 'admin',
      require_mfa: false,
    }).require_mfa,
  ).toBe(true)
})
