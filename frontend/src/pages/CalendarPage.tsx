import { useState } from 'react'
import { Landmark, Loader2, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageSkeleton } from '@/components/ui/page-skeleton'
import QueryErrorState from '@/components/ui/query-error-state'
import CalendarFilters from '@/features/calendar/components/CalendarFilters'
import CalendarSummaryCards from '@/features/calendar/components/CalendarSummaryCards'
import EventFormDialog from '@/features/calendar/components/EventFormDialog'
import EventList from '@/features/calendar/components/EventList'
import MarketEventsCard from '@/features/calendar/components/MarketEventsCard'
import PassiveIncomeCard from '@/features/calendar/components/PassiveIncomeCard'
import UpcomingEventsCard from '@/features/calendar/components/UpcomingEventsCard'
import { useCompleteEvent, useDeleteEvent, useSeedTaxEvents } from '@/features/calendar/mutations'
import {
  useCalendarEvents,
  useCalendarSummary,
  useEventTypes,
  useMarketEvents,
  usePassiveIncome,
  useUpcomingEvents,
} from '@/features/calendar/queries'
import type { CalendarEvent } from '@/features/calendar/types'

export default function CalendarPage() {
  const [isCreating, setIsCreating] = useState(false)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)
  const [incomeOnly, setIncomeOnly] = useState(false)

  const { data: eventTypes } = useEventTypes()
  const events = useCalendarEvents(showCompleted, incomeOnly)
  const { data: upcoming } = useUpcomingEvents()
  const { data: summary } = useCalendarSummary()
  const { data: passiveIncome } = usePassiveIncome()
  const { data: marketEvents } = useMarketEvents()
  const complete = useCompleteEvent()
  const seedTax = useSeedTaxEvents()
  const remove = useDeleteEvent()

  const typeOf = (type: string) => eventTypes?.find((t) => t.value === type)
  const closeForm = () => {
    setIsCreating(false)
    setEditing(null)
  }

  if (events.isLoading) {
    return <PageSkeleton titre="Calendrier" description="Gérez vos échéances et événements financiers." forme="liste" action />
  }

  if (events.error && !events.data) {
    return <QueryErrorState error={events.error} onRetry={events.refetch} title="Impossible de charger le calendrier" />
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-serif font-medium">Calendrier</h1>
          <p className="text-muted-foreground">
            Gérez vos échéances et événements financiers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => seedTax.mutate()} disabled={seedTax.isPending}>
            {seedTax.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Landmark className="h-4 w-4 mr-2" />}
            Ajouter les échéances fiscales FR
          </Button>
          <Button onClick={() => setIsCreating(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Nouvel événement
          </Button>
        </div>
      </div>

      {summary && <CalendarSummaryCards summary={summary} />}
      {passiveIncome && <PassiveIncomeCard income={passiveIncome} />}
      {marketEvents && marketEvents.length > 0 && <MarketEventsCard events={marketEvents} />}
      {upcoming && upcoming.length > 0 && <UpcomingEventsCard events={upcoming} typeOf={typeOf} onComplete={complete.mutate} />}

      <CalendarFilters
        showCompleted={showCompleted}
        onShowCompleted={setShowCompleted}
        incomeOnly={incomeOnly}
        onIncomeOnly={setIncomeOnly}
      />

      <EventList
        events={events.data}
        typeOf={typeOf}
        onComplete={complete.mutate}
        onEdit={setEditing}
        onDelete={remove.mutate}
        onCreate={() => setIsCreating(true)}
      />

      <EventFormDialog open={isCreating || editing !== null} event={editing} eventTypes={eventTypes} onClose={closeForm} />
    </div>
  )
}
