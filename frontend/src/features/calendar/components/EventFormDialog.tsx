import { useState, type FormEvent } from 'react'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { toEventPayload } from '../form'
import { useCreateEvent, useUpdateEvent } from '../mutations'
import type { CalendarEvent, EventTypeCode, EventTypeInfo } from '../types'
import EventFormFields from './EventFormFields'

type Props = {
  open: boolean
  event: CalendarEvent | null
  eventTypes: EventTypeInfo[] | undefined
  onClose: () => void
}

function EventForm({ event, eventTypes, onClose }: Omit<Props, 'open'>) {
  const [eventType, setEventType] = useState<EventTypeCode>((event?.event_type as EventTypeCode | undefined) || 'other')
  const [currency, setCurrency] = useState(event?.currency || 'EUR')
  const create = useCreateEvent(onClose)
  const update = useUpdateEvent(onClose)
  const pending = create.isPending || update.isPending

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const body = toEventPayload(new FormData(e.currentTarget), eventType, currency)
    if (event) update.mutate({ id: event.id, body })
    else create.mutate(body)
  }

  return (
    <form onSubmit={submit}>
      <EventFormFields
        event={event}
        eventTypes={eventTypes}
        eventType={eventType}
        onEventType={setEventType}
        currency={currency}
        onCurrency={setCurrency}
      />
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Annuler
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {event ? 'Enregistrer' : 'Créer'}
        </Button>
      </DialogFooter>
    </form>
  )
}

export default function EventFormDialog({ open, event, eventTypes, onClose }: Props) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{event ? "Modifier l'événement" : 'Nouvel événement'}</DialogTitle>
          <DialogDescription>
            {event ? "Modifiez les informations de l'événement." : 'Ajoutez un nouvel événement à votre calendrier.'}
          </DialogDescription>
        </DialogHeader>
        <EventForm key={event?.id ?? 'new'} event={event} eventTypes={eventTypes} onClose={onClose} />
      </DialogContent>
    </Dialog>
  )
}
