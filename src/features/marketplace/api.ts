import { api } from '../../api/client'
import type { Caregiver, CaregiverDocument, CaregiverReview, Product } from '../../api/types'
import type {
  parseCaregiverReview,
  parseDocumentReview,
  parsePoints,
  parseReview,
  ProductInput,
} from './forms'

const caregiver = (id: string) => '/marketplace/caregivers/' + encodeURIComponent(id)
const review = (id: string) => '/marketplace/reviews/' + encodeURIComponent(id)

export const marketplaceUrls = { caregiver, reviews: (id: string) => caregiver(id) + '/reviews' }

export const marketplaceApi = {
  createProduct: (input: ProductInput) => api.post<Product>('/marketplace/products', input),
  updateProduct: (id: string, input: ProductInput) =>
    api.patch<Product>('/marketplace/products/' + encodeURIComponent(id), input),
  reviewCaregiver: (id: string, input: ReturnType<typeof parseCaregiverReview>) =>
    api.patch<Caregiver>(caregiver(id), input),
  reviewDocument: (id: string, docType: string, input: ReturnType<typeof parseDocumentReview>) =>
    api.post<CaregiverDocument>(
      caregiver(id) + '/documents/' + encodeURIComponent(docType) + '/review',
      input,
    ),
  createReview: (input: ReturnType<typeof parseReview>) =>
    api.post<CaregiverReview>('/marketplace/reviews', input),
  archiveReview: (id: string, archived: boolean) =>
    api.patch<CaregiverReview>(review(id), { archived }),
  deleteReview: (id: string) => api.delete<void>(review(id)),
  awardPoints: (id: string, input: ReturnType<typeof parsePoints>) =>
    api.post<{ total_points: number }>(caregiver(id) + '/points', input),
}
