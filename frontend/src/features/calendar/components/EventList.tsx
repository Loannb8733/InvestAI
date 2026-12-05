import { Calendar as CalendarIcon, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/empty-state'
import type { CalendarEvent, EventTypeInfo } from '../types'
import EventCard from './EventCard'

type Props = {
  events: CalendarEvent[] | undefined
  typeOf: (type: string) => EventTypeInfo | undefined
  onComplete: (id: string) => void
  onEdit: (event: CalendarEvent) => void
  onDelete: (id: string) => void
  onCreate: () => void
}

export default function EventList({ events, typeOf, onComplete, onEdit, onDelete, onCreate }: Props) {
  if (!events || events.length === 0) {
    return (
      <EmptyState
        icon={CalendarIcon}
        title="Aucun événement"
        description="Ajoutez des événements pour suivre vos dividendes, loyers et échéances."
        action={
          <Button onClick={onCreate}>
            <Plus className="h-4 w-4 mr-2" />
            Créer un événement
          </Button>
        }
      />
    )
  }
  return (
    <div className="space-y-3">
      {events.map((event) => (
        <EventCard
          key={event.id}
          event={event}
          typeInfo={typeOf(event.event_type)}
          onComplete={() => onComplete(event.id)}
          onEdit={() => onEdit(event)}
          onDelete={() => {
            if (confirm('Supprimer cet événement ?')) onDelete(event.id)
          }}
        />
      ))}
    </div>
  )
}
