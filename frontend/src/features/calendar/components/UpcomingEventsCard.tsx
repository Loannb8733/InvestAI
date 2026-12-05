import { Check, Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatEventDate } from '../format'
import type { CalendarEvent, EventTypeInfo } from '../types'
import EventAmount from './EventAmount'
import EventTypeIcon from './EventTypeIcon'

type Props = {
  events: CalendarEvent[]
  typeOf: (type: string) => EventTypeInfo | undefined
  onComplete: (id: string) => void
}

export default function UpcomingEventsCard({ events, typeOf, onComplete }: Props) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Prochains événements (30 jours)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {events.slice(0, 5).map((event) => {
            const color = typeOf(event.event_type)?.color
            return (
              <div key={event.id} className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full flex items-center justify-center" style={{ backgroundColor: `${color}20` }}>
                    <span style={{ color }}>
                      <EventTypeIcon type={event.event_type} />
                    </span>
                  </div>
                  <div>
                    <p className="font-medium">{event.title}</p>
                    <p className="text-sm text-muted-foreground">{formatEventDate(event.event_date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {event.amount !== null && (
                    <span className="font-medium text-gain">
                      <EventAmount amount={event.amount} currency={event.currency} />
                    </span>
                  )}
                  <Button size="sm" variant="outline" onClick={() => onComplete(event.id)} aria-label="Marquer comme complété">
                    <Check className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
