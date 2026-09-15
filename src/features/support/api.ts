import { api } from '../../api/client'
import type { Reply, Ticket } from '../../api/types'
import type { NewTicketInput, TicketUpdateInput } from './forms'

export const ticketPath = (id: string) => '/support/tickets/' + encodeURIComponent(id)
export const supportApi = {
  create: (input: NewTicketInput) => api.post<Ticket>('/support/tickets', input),
  update: (id: string, input: TicketUpdateInput) => api.patch<Ticket>(ticketPath(id), input),
  reply: (id: string, input: { body: string; internal: boolean }) =>
    api.post<Reply>(ticketPath(id) + '/replies', input),
}
