import { Check, Edit, Landmark, RefreshCw, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { eventColor, formatEventDate, isOverdue } from '../format'
import type { CalendarEvent, EventTypeInfo } from '../types'
import EventAmount from './EventAmount'
import EventTypeIcon from './EventTypeIcon'

type Props = {
  event: CalendarEvent
  typeInfo: EventTypeInfo | undefined
  onComplete: () => void
  onEdit: () => void
  onDelete: () => void
}

function EventBadges({ event, overdue }: { event: CalendarEvent; overdue: boolean }) {
  return (
    <>
      {event.source_project_id && (
        <Badge variant="outline" className="text-xs text-gain border-gain/30">
          Crowdfunding
        </Badge>
      )}
      {event.is_recurring && (
        <Badge variant="outline" className="text-xs">
          <RefreshCw className="h-3 w-3 mr-1" />
          Récurrent
        </Badge>
      )}
      {event.is_completed && (
        <Badge variant="secondary" className="text-xs">
          Complété
        </Badge>
      )}
      {overdue && (
        <Badge variant="destructive" className="text-xs">
          En retard
        </Badge>
      )}
    </>
  )
}

export default function EventCard({ event, typeInfo, onComplete, onEdit, onDelete }: Props) {
  const color = eventColor(event, typeInfo)
  const overdue = isOverdue(event)
  return (
    <Card elevation="raised" className={`${event.is_completed ? 'opacity-60' : ''} ${overdue ? 'border-loss' : ''}`}>
      <CardContent className="py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-full flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
              <span style={{ color }}>
                {event.source_project_id ? <Landmark className="h-4 w-4" /> : <EventTypeIcon type={event.event_type} />}
              </span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className={`font-medium ${event.is_completed ? 'line-through' : ''}`}>{event.title}</h3>
                <EventBadges event={event} overdue={overdue} />
              </div>
              <p className="text-sm text-muted-foreground">
                {formatEventDate(event.event_date)}
                {event.description && ` - ${event.description}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              {event.amount !== null && (
                <p className="font-medium text-gain">
                  <EventAmount amount={event.amount} currency={event.currency} />
                </p>
              )}
              {typeInfo && (
                <Badge style={{ backgroundColor: typeInfo.color }} className="text-white text-xs">
                  {typeInfo.label}
                </Badge>
              )}
            </div>
            <div className="flex gap-1">
              {!event.is_completed && (
                <Button size="icon" variant="outline" onClick={onComplete} aria-label="Marquer comme complété">
                  <Check className="h-4 w-4" />
                </Button>
              )}
              <Button size="icon" variant="ghost" onClick={onEdit} aria-label="Modifier l'événement">
                <Edit className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={onDelete} aria-label="Supprimer l'événement">
                <Trash2 className="h-4 w-4 text-destructive" />
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
