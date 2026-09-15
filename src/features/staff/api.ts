import { api } from '../../api/client'
import { getSession, getSessionVersion, updateSession } from '../../api/session'
import type { Staff } from '../../api/types'
import type { StaffCreate, StaffUpdate } from './forms'

export const staffApi = {
  create: (input: StaffCreate) => api.post<Staff>('/users', input),
  update: (id: string, input: StaffUpdate) =>
    api.patch<Staff>('/users/' + encodeURIComponent(id), input),
  refreshOwnProfile: async () => {
    const version = getSessionVersion()
    const admin = await api.get<Staff>('/auth/me')
    const current = getSession()
    if (current) updateSession({ ...current, admin }, version)
  },
}
