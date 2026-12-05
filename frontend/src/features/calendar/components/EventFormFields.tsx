import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { CalendarEvent, EventTypeCode, EventTypeInfo } from '../types'

type Props = {
  event: CalendarEvent | null
  eventTypes: EventTypeInfo[] | undefined
  eventType: EventTypeCode
  onEventType: (value: EventTypeCode) => void
  currency: string
  onCurrency: (value: string) => void
}

export default function EventFormFields({ event, eventTypes, eventType, onEventType, currency, onCurrency }: Props) {
  return (
    <div className="space-y-4 py-4">
      <div className="space-y-2">
        <Label htmlFor="title">Titre *</Label>
        <Input id="title" name="title" defaultValue={event?.title || ''} placeholder="Dividende Apple" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="event_type">Type *</Label>
        <Select value={eventType} onValueChange={(value) => onEventType(value as EventTypeCode)}>
          <SelectTrigger>
            <SelectValue placeholder="Sélectionnez un type" />
          </SelectTrigger>
          <SelectContent>
            {eventTypes?.map((type) => (
              <SelectItem key={type.value} value={type.value}>
                <div className="flex items-center gap-2">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: type.color }} />
                  {type.label}
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="event_date">Date *</Label>
        <Input
          id="event_date"
          name="event_date"
          type="datetime-local"
          defaultValue={event ? new Date(event.event_date).toISOString().slice(0, 16) : ''}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="amount">Montant</Label>
          <Input id="amount" name="amount" type="number" step="0.01" defaultValue={event?.amount || ''} placeholder="100.00" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Devise</Label>
          <Select value={currency} onValueChange={onCurrency}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EUR">EUR</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
              <SelectItem value="GBP">GBP</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" defaultValue={event?.description || ''} placeholder="Détails de l'événement..." rows={2} />
      </div>

      <div className="flex items-center gap-2">
        <Checkbox id="is_recurring" name="is_recurring" defaultChecked={event?.is_recurring || false} />
        <Label htmlFor="is_recurring">Événement récurrent</Label>
      </div>

      <div className="space-y-2">
        <Label htmlFor="recurrence_rule">Fréquence de récurrence</Label>
        <Select name="recurrence_rule" defaultValue={event?.recurrence_rule || ''}>
          <SelectTrigger>
            <SelectValue placeholder="Sélectionnez une fréquence" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="DAILY">Quotidien</SelectItem>
            <SelectItem value="WEEKLY">Hebdomadaire</SelectItem>
            <SelectItem value="MONTHLY">Mensuel</SelectItem>
            <SelectItem value="YEARLY">Annuel</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
