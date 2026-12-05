import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { FREQUENCIES, frequencyOf, localInputValue, type Choices } from '../form'
import type { CalendarEvent, EventTypeCode, EventTypeInfo } from '../types'

type Props = {
  event: CalendarEvent | null
  eventTypes: EventTypeInfo[] | undefined
  choices: Choices
  onChoices: (next: Partial<Choices>) => void
  error: string | undefined
}

export default function EventFormFields({ event, eventTypes, choices, onChoices, error }: Props) {
  return (
    <div className="space-y-4 py-4">
      <div className="space-y-2">
        <Label htmlFor="title">Titre *</Label>
        <Input id="title" name="title" defaultValue={event?.title || ''} placeholder="Dividende Apple" required />
      </div>

      <div className="space-y-2">
        <Label htmlFor="event_type">Type *</Label>
        <Select value={choices.eventType} onValueChange={(value) => onChoices({ eventType: value as EventTypeCode })}>
          <SelectTrigger id="event_type">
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
          defaultValue={event ? localInputValue(event.event_date) : ''}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="amount">Montant</Label>
          <Input id="amount" name="amount" type="number" step="0.01" defaultValue={event?.amount ?? ''} placeholder="100.00" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="currency">Devise</Label>
          <Select value={choices.currency} onValueChange={(currency) => onChoices({ currency })}>
            <SelectTrigger id="currency">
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
        <Checkbox id="is_recurring" checked={choices.recurring} onCheckedChange={(checked) => onChoices({ recurring: checked === true })} />
        <Label htmlFor="is_recurring">Événement récurrent</Label>
      </div>

      <div className="space-y-2">
        <Label htmlFor="recurrence_rule">Fréquence de récurrence</Label>
        <Select name="recurrence_rule" defaultValue={frequencyOf(event?.recurrence_rule)} disabled={!choices.recurring}>
          <SelectTrigger id="recurrence_rule">
            <SelectValue placeholder="Sélectionnez une fréquence" />
          </SelectTrigger>
          <SelectContent>
            {FREQUENCIES.map((frequency) => (
              <SelectItem key={frequency.value} value={frequency.value}>
                {frequency.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}
