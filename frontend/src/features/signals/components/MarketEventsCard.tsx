import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Globe } from 'lucide-react'
import { useMarketEvents } from '../queries'

export default function MarketEventsCard() {
  const { data: events, isError } = useMarketEvents()

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Globe className="h-4 w-4 text-accent" />
          Événements de marché à venir
        </CardTitle>
        <CardDescription>Échéances crypto, macro et fiscales susceptibles d'influencer le marché</CardDescription>
      </CardHeader>
      <CardContent>
        {isError ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            Impossible de charger les événements de marché
          </p>
        ) : events && events.length > 0 ? (
          <div className="relative">
            <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-muted" />
            <div className="space-y-4">
              {events.slice(0, 6).map((event, i) => {
                const dotColor = event.category === 'fiscal' ? 'bg-warning' : 'bg-accent'
                const textColor = event.category === 'fiscal' ? 'text-warning' : 'text-accent'
                return (
                  <div key={i} className="relative flex items-start gap-4 pl-10">
                    <div className={`absolute left-2.5 top-1.5 w-3 h-3 rounded-full ${dotColor} ring-2 ring-background`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-sm">{event.title}</span>
                        <Badge variant="outline" className={`text-xs ${textColor}`}>
                          {event.category}
                        </Badge>
                        {event.impact === 'high' && (
                          <Badge variant="destructive" className="text-xs">Impact fort</Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">{event.description}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {new Date(event.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                        {' '}· dans {event.days_until} jour{event.days_until > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-6">
            Aucun événement de marché à venir
          </p>
        )}
      </CardContent>
    </Card>
  )
}
