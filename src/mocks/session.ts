import type { AdminRole, Session } from '../api/types'

const names: Record<AdminRole, string> = {
  admin: 'María González',
  analyst: 'Diego Fuentes',
  support: 'Carolina Rojas',
  editor: 'Ana Martínez',
  moderator: 'Pablo Soto',
}

export function createDemoSession(role: AdminRole): Session {
  return {
    access_token: 'demo',
    refresh_token: 'demo',
    demo: true,
    admin: {
      id: `demo-staff-${Object.keys(names).indexOf(role)}`,
      full_name: names[role],
      email: `${role}@example.com`,
      role,
      mfa_enabled: false,
    },
  }
}
