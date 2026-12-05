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
import ConfirmDeleteDialog from '@/features/portfolio/components/ConfirmDeleteDialog'

export default function CalendarPage() {
  const [isCreating, setIsCreating] = useState(false)
  const [editing, setEditing] = useState<CalendarEvent | null>(null)
  const [toDelete, setToDelete] = useState<CalendarEvent | null>(null)
  const [showCompleted, setShowCompleted] = useState(false)
  const [incomeOnly, setIncomeOnly] = useState(false)

  const types = useEventTypes()
  const events = useCalendarEvents(showCompleted, incomeOnly)
  const upcoming = useUpcomingEvents()
  const summary = useCalendarSummary()
  const passiveIncome = usePassiveIncome()
  const marketEvents = useMarketEvents()
  const complete = useCompleteEvent()
  const seedTax = useSeedTaxEvents()
  const remove = useDeleteEvent()

  const typeOf = (type: string) => types.data?.find((t) => t.value === type)
  const create = types.isError ? undefined : () => setIsCreating(true)
  const unavailable = [
    summary.isError && 'résumé',
    passiveIncome.isError && 'revenus passifs',
    upcoming.isError && 'prochains événements',
    marketEvents.isError && 'événements marché',
    types.isError && "types d'événements (création impossible)",
  ].filter((name): name is string => typeof name === 'string')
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
          <Button onClick={create} disabled={!create}>
            <Plus className="h-4 w-4 mr-2" />
            Nouvel événement
          </Button>
        </div>
      </div>

      {unavailable.length > 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {`Indisponible pour le moment : ${unavailable.join(', ')}.`}
        </p>
      )}
      {summary.data && <CalendarSummaryCards summary={summary.data} />}
      {passiveIncome.data && <PassiveIncomeCard income={passiveIncome.data} />}
      {marketEvents.data && marketEvents.data.length > 0 && <MarketEventsCard events={marketEvents.data} />}
      {upcoming.data && upcoming.data.length > 0 && (
        <UpcomingEventsCard events={upcoming.data} typeOf={typeOf} onComplete={complete.mutate} />
      )}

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
        onDelete={setToDelete}
        onCreate={create}
      />

      <EventFormDialog open={isCreating || editing !== null} event={editing} eventTypes={types.data} onClose={closeForm} />
      <ConfirmDeleteDialog
        title="Supprimer l'événement"
        subject={toDelete?.title ?? null}
        question="Voulez-vous supprimer l'événement"
        consequence="Il sera retiré du calendrier et des revenus attendus."
        pending={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id, { onSettled: () => setToDelete(null) })}
        onCancel={() => setToDelete(null)}
      />
    </div>
  )
}
