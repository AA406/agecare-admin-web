import { api } from '../../api/client'
import type { ContentItem } from '../../api/types'
import type { ContentInput, NewContentInput } from './forms'

const itemPath = (id: string) => '/content/items/' + encodeURIComponent(id)
export const contentApi = {
  create: (input: NewContentInput) => api.post<ContentItem>('/content/items', input),
  update: (id: string, input: ContentInput) => api.patch<ContentItem>(itemPath(id), input),
  publish: (id: string) => api.post(itemPath(id) + '/publish'),
  unpublish: (id: string) => api.post(itemPath(id) + '/unpublish'),
  delete: (id: string) => api.delete(itemPath(id)),
}
