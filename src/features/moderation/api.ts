import { api } from '../../api/client'
import { choiceField, textField } from '../../lib/forms'
import type { FormValues } from '../../lib/forms'

export async function decideModeration(
  id: string,
  action: 'approve' | 'reject',
  values: FormValues,
) {
  const note = textField(values, 'note', 0, 1000)
  const reason_code =
    action === 'reject'
      ? choiceField(values, 'reason_code', ['offensive', 'spam', 'privacy', 'off_topic', 'other'])
      : undefined
  if (reason_code === 'other' && !note) throw new Error('Detalla el motivo del rechazo.')
  return api.post('/moderation/queue/' + encodeURIComponent(id) + '/' + action, {
    ...(reason_code ? { reason_code } : {}),
    note: note || null,
  })
}
