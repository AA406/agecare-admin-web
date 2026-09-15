import { api } from '../../api/client'
import type { Product, Caregiver } from '../../api/types'
import type { ProductInput, parseCaregiverReview } from './forms'

export const marketplaceApi = {
  createProduct: (input: ProductInput) => api.post<Product>('/marketplace/products', input),
  updateProduct: (id: string, input: ProductInput) =>
    api.patch<Product>('/marketplace/products/' + encodeURIComponent(id), input),
  reviewCaregiver: (id: string, input: ReturnType<typeof parseCaregiverReview>) =>
    api.patch<Caregiver>('/marketplace/caregivers/' + encodeURIComponent(id), input),
}
