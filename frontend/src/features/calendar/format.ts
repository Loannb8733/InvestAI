import type { CalendarEvent, EventTypeInfo } from './types'

const asUtc = (date: string) => (date.endsWith('Z') || date.includes('+') ? date : `${date}Z`)

export function unconvertedNote(currencies: string[]): string {
  return `Montants en ${currencies.join(', ')} non comptés : taux de change indisponible.`
}

export const formatCount = (n: number) => Math.round(n).toString()

export function formatMonthLabel(month: string) {
  const [year, monthIndex] = month.split('-').map(Number)
  return new Date(year, monthIndex - 1, 1).toLocaleDateString('fr-FR', { month: 'short' })
}

export function formatEventDate(date: string) {
  return new Date(asUtc(date)).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })
}

export function isOverdue(event: CalendarEvent) {
  return !event.is_completed && new Date(asUtc(event.event_date)) < new Date()
}

export function eventColor(event: CalendarEvent, typeInfo: EventTypeInfo | undefined) {
  if (event.source_project_id) return 'oklch(var(--chart-3))'
  return typeInfo?.color || 'oklch(var(--muted-foreground))'
}
