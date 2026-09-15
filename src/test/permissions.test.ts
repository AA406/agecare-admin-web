import { describe, expect, it } from 'vitest'
import { canAccess, readPermissions, ticketTransitions } from '../lib/permissions'
import type { Admin, AdminRole, Module } from '../api/types'
const admin = (role: AdminRole): Admin => ({
  id: 'test',
  full_name: 'Persona de prueba',
  email: 'test@example.com',
  mfa_enabled: false,
  role,
})
describe('Permisos de la API administrativa · PB-09', () => {
  it.each(['admin', 'analyst', 'support', 'editor', 'moderator'] as const)(
    'respeta todos los módulos de lectura para %s',
    (role) => {
      for (const [module, roles] of Object.entries(readPermissions))
        expect(canAccess(admin(role), module as Module)).toBe(roles.includes(role))
    },
  )
  it('un analista nunca puede modificar datos', () => {
    for (const module of Object.keys(readPermissions))
      expect(canAccess(admin('analyst'), module as Module, true)).toBe(false)
  })
  it('soporte puede editar tickets e incidentes pero no staff', () => {
    expect(canAccess(admin('support'), 'support', true)).toBe(true)
    expect(canAccess(admin('support'), 'ops', true)).toBe(true)
    expect(canAccess(admin('support'), 'staff')).toBe(false)
  })
  it('un moderador solo lee el marketplace y puede moderar', () => {
    expect(canAccess(admin('moderator'), 'marketplace')).toBe(true)
    expect(canAccess(admin('moderator'), 'marketplace', true)).toBe(false)
    expect(canAccess(admin('moderator'), 'moderation', true)).toBe(true)
  })
  it('respeta las restricciones recibidas en auth/me', () => {
    expect(canAccess({ ...admin('admin'), permissions: ['support'] }, 'staff')).toBe(false)
  })
  it('no autoriza sin sesión', () => expect(canAccess(undefined, 'metrics')).toBe(false))
})
describe('Transiciones de tickets · PB-11', () => {
  it('un ticket cerrado no se puede reabrir', () => expect(ticketTransitions.closed).toEqual([]))
  it('un ticket abierto se debe atender o resolver antes de cerrar', () => {
    expect(ticketTransitions.open).not.toContain('closed')
    expect(ticketTransitions.open).toContain('in_progress')
  })
  it('un ticket resuelto se puede reabrir o cerrar', () =>
    expect(ticketTransitions.resolved).toEqual(['in_progress', 'closed']))
})
