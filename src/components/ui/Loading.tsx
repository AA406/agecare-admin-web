import { LoaderCircle } from 'lucide-react'

export function Loading({ text = 'Cargando información…' }: { text?: string }) {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" size={22} />
      <span>{text}</span>
    </div>
  )
}
