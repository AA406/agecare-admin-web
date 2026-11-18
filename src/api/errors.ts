export class ApiError extends Error {
  constructor(
    message: string,
    public status = 0,
    public code = 'NETWORK_ERROR',
    public details: { field?: string; issue?: string }[] = [],
    public requestId?: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function parseError(response: Response) {
  const data = await response.json().catch(() => null)
  return new ApiError(
    data?.error?.message ||
      // Algunos módulos integrados (juegos) responden con el formato propio de FastAPI: {"detail": "…"}.
      (typeof data?.detail === 'string' ? data.detail : '') ||
      (response.status === 401
        ? 'Tu sesión expiró. Vuelve a iniciar sesión.'
        : `No se pudo completar la solicitud (${response.status}).`),
    response.status,
    data?.error?.code || 'HTTP_ERROR',
    Array.isArray(data?.error?.details) ? data.error.details : [],
    data?.error?.request_id,
  )
}
