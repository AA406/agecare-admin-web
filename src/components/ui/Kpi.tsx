import type { ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'

import { percent } from '../../lib/format'

export function Kpi({
  title,
  value,
  note,
  delta,
  icon,
  inverse = false,
}: {
  title: string
  value: string
  note?: string
  delta?: number | null
  icon?: ReactNode
  inverse?: boolean
}) {
  return (
    <div className="kpi">
      <div className="kpi-title">
        {title}
        <span className="kpi-icon">{icon}</span>
      </div>
      <div className="kpi-value">{value}</div>
      <div className="kpi-bottom">
        {delta != null && (
          <span
            className={`delta ${(inverse ? delta <= 0 : delta >= 0) ? 'positive' : 'negative'}`}
          >
            {delta >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {percent(Math.abs(delta))}
          </span>
        )}
        <span>{note || 'Sin comparación disponible'}</span>
      </div>
    </div>
  )
}
