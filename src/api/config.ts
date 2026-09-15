export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1/admin').replace(/\/$/, '')
export const DEMO_ENABLED =
  import.meta.env.VITE_ENABLE_DEMO === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_ENABLE_DEMO !== 'false')
