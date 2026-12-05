import type { EventCreate, EventTypeCode } from './types'

export type Choices = { eventType: EventTypeCode; currency: string; recurring: boolean }

export const FREQUENCIES = [
  { value: 'DAILY', label: 'Quotidien' },
  { value: 'WEEKLY', label: 'Hebdomadaire' },
  { value: 'MONTHLY', label: 'Mensuel' },
  { value: 'YEARLY', label: 'Annuel' },
]

const pad = (n: number) => String(n).padStart(2, '0')
const field = (form: FormData, name: string) => String(form.get(name) ?? '').trim()

export function frequencyOf(rule: string | null | undefined): string {
  const upper = (rule ?? '').toUpperCase()
  return FREQUENCIES.find((frequency) => upper.includes(frequency.value))?.value ?? ''
}

export function localInputValue(date: string): string {
  const d = new Date(date)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function formError(form: FormData): string | undefined {
  if (!field(form, 'title')) return 'Le titre est obligatoire.'
  if (Number.isNaN(new Date(field(form, 'event_date')).getTime())) return 'La date est obligatoire.'
  return undefined
}

export function toEventPayload(form: FormData, choices: Choices, clearing: boolean): EventCreate {
  const blank = clearing ? null : undefined
  const text = (name: string) => field(form, name) || blank
  const amount = text('amount')
  return {
    title: field(form, 'title'),
    description: text('description'),
    event_type: choices.eventType,
    event_date: new Date(field(form, 'event_date')).toISOString(),
    is_recurring: choices.recurring,
    recurrence_rule: choices.recurring ? text('recurrence_rule') : blank,
    amount: typeof amount === 'string' ? parseFloat(amount) : amount,
    currency: choices.currency,
  }
}
