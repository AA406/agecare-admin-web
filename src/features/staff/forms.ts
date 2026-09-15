import { booleanField, choiceField, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'
import type { AdminRole } from '../../api/types'

export interface StaffUpdate {
  full_name: string
  role: AdminRole
  is_active?: boolean
}
export interface StaffCreate {
  full_name: string
  email: string
  role: AdminRole
  require_mfa: boolean
}
const roles = ['admin', 'analyst', 'support', 'editor', 'moderator'] as const
export function parseStaffUpdate(values: FormValues, ownAccount: boolean): StaffUpdate {
  return {
    full_name: textField(values, 'full_name', 2, 120),
    role: choiceField(values, 'role', roles),
    ...(!ownAccount ? { is_active: booleanField(values, 'is_active') } : {}),
  }
}
export function parseStaffCreate(values: FormValues): StaffCreate {
  const role = choiceField(values, 'role', roles)
  return {
    full_name: textField(values, 'full_name', 2, 120),
    email: textField(values, 'email', 3, 254),
    role,
    require_mfa: role === 'admin' || booleanField(values, 'require_mfa'),
  }
}
