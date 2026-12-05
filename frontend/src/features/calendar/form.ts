import type { EventCreate, EventTypeCode } from './types'

export function toEventPayload(form: FormData, eventType: EventTypeCode, currency: string): EventCreate {
  const text = (name: string) => (form.get(name) as string | null) || undefined
  const amount = text('amount')
  return {
    title: form.get('title') as string,
    description: text('description'),
    event_type: eventType,
    event_date: form.get('event_date') as string,
    is_recurring: form.get('is_recurring') === 'on',
    recurrence_rule: text('recurrence_rule'),
    amount: amount ? parseFloat(amount) : undefined,
    currency: currency || 'EUR',
  }
}
