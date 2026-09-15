import { ChevronLeft, ChevronRight } from 'lucide-react'

export function Pagination({
  page,
  total,
  size = 10,
  onChange,
}: {
  page: number
  total: number
  size?: number
  onChange: (p: number) => void
}) {
  return (
    <div className="pagination">
      <span>
        {total === 0
          ? '0 registros'
          : `${(page - 1) * size + 1}–${Math.min(page * size, total)} de ${total} registros`}
      </span>
      <div>
        <button
          className="icon-btn"
          aria-label="Página anterior"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        >
          <ChevronLeft size={17} />
        </button>
        <span>
          Página {page} de {Math.max(1, Math.ceil(total / size))}
        </span>
        <button
          className="icon-btn"
          aria-label="Página siguiente"
          disabled={page * size >= total}
          onClick={() => onChange(page + 1)}
        >
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  )
}
