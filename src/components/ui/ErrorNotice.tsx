import { AlertCircle, RefreshCw } from 'lucide-react'

import { ApiError } from '../../api/errors'

// `labels` traduce los campos que informa la API (p. ej. `body.full_name`) a su nombre visible.
export function ErrorNotice({
  error,
  retry,
  labels = {},
}: {
  error: unknown
  retry?: () => void
  labels?: Record<string, string>
}) {
  return (
    <div className="error-notice" role="alert">
      <AlertCircle size={20} />
      <div>
        <strong>
          {error instanceof Error ? error.message : 'No se pudo completar la operación.'}
        </strong>
        {error instanceof ApiError && error.details.length > 0 && (
          <ul>
            {error.details.map((d, i) => (
              <li key={i}>
                {d.field ? `${labels[d.field.split('.').at(-1) ?? d.field] ?? d.field}: ` : ''}
                {d.issue}
              </li>
            ))}
          </ul>
        )}
        {error instanceof ApiError && error.requestId && (
          <small>Referencia: {error.requestId}</small>
        )}
      </div>
      {retry && (
        <button className="btn btn-small" onClick={retry}>
          <RefreshCw size={14} />
          Reintentar
        </button>
      )}
    </div>
  )
}
