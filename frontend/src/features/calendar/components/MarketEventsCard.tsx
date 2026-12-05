import { Globe } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { counted } from '@/lib/utils'
import type { MarketEvent } from '../types'

const CATEGORIES: Record<string, { label: string; dot: string; text: string }> = {
  crypto: { label: 'Crypto', dot: 'bg-accent', text: 'text-accent' },
  macro: { label: 'Macro', dot: 'bg-primary', text: 'text-primary' },
  fiscal: { label: 'Fiscal', dot: 'bg-warning', text: 'text-warning' },
}

const categoryOf = (category: string) =>
  CATEGORIES[category] ?? { label: category, dot: 'bg-muted-foreground', text: 'text-muted-foreground' }

function MarketEventRow({ event }: { event: MarketEvent }) {
  const category = categoryOf(event.category)
  return (
    <div className="relative flex items-start gap-4 pl-10">
      <div className={`absolute left-2.5 top-1.5 w-3 h-3 rounded-full ${category.dot} ring-2 ring-background`} />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-medium text-sm">{event.title}</span>
          <Badge variant="outline" className={`text-xs ${category.text}`}>
            {category.label}
          </Badge>
          {event.impact === 'high' && (
            <Badge variant="destructive" className="text-xs">Impact fort</Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">{event.description}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {`${new Date(event.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })} · dans ${counted(event.days_until, 'jour', 'jours')}`}
        </p>
      </div>
    </div>
  )
}

export default function MarketEventsCard({ events }: { events: MarketEvent[] }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-accent" />
          Événements marché à venir
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="relative">
          <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-muted" />
          <div className="space-y-4">
            {events.slice(0, 8).map((event, i) => (
              <MarketEventRow key={i} event={event} />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4 mt-4 pt-4 border-t text-xs text-muted-foreground">
          {Object.values(CATEGORIES).map((category) => (
            <div key={category.label} className="flex items-center gap-1">
              <div className={`w-2 h-2 rounded-full ${category.dot}`} /> {category.label}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
