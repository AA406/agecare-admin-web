import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react'

import { label } from '../../lib/format'

export function Badge({ value, text }: { value: string; text?: string }) {
  const good = [
    'operational',
    'resolved',
    'approved',
    'published',
    'completed',
    'active',
    'authorized',
    'succeeded',
  ].includes(value)
  const bad = [
    'outage',
    'critical',
    'rejected',
    'suspended',
    'inactive',
    'failed',
    'canceled',
    'expired',
  ].includes(value)
  const warn = [
    'degraded',
    'high',
    'pending',
    'investigating',
    'observing',
    'waiting_user',
    'past_due',
    'incomplete',
    'unknown',
    'partially_refunded',
  ].includes(value)
  const Icon = good ? CheckCircle2 : bad ? AlertCircle : warn ? AlertTriangle : Info
  return (
    <span className={`badge ${good ? 'good' : bad ? 'bad' : warn ? 'warn' : 'neutral'}`}>
      <Icon size={13} aria-hidden="true" />
      {text || label(value)}
    </span>
  )
}
