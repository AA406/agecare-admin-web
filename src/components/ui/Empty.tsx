import { Inbox } from 'lucide-react'

export function Empty({
  title = 'No hay resultados',
  description = 'Prueba con otros filtros o agrega un registro.',
}: {
  title?: string
  description?: string
}) {
  return (
    <div className="empty">
      <Inbox size={32} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  )
}
