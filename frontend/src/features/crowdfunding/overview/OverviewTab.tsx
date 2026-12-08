import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import EmptyState from '@/components/ui/empty-state'
import { SkeletonStatCard } from '@/components/ui/skeleton'
import { Landmark, ArrowRight, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import QueryErrorState from '@/components/ui/query-error-state'
import { queryKeys } from '@/lib/queryKeys'
import { crowdfundingApi } from '../api'
import { useCrowdfundingDashboard } from '../queries'
import type { CashflowMonth } from '../types'
import OverviewKpis from './OverviewKpis'
import PlatformBreakdownCard from './PlatformBreakdownCard'
import StatusOverviewCard from './StatusOverviewCard'
import CashflowCard from './CashflowCard'
import RecentProjectsCard from './RecentProjectsCard'

export default function OverviewTab() {
  const queryClient = useQueryClient()
  const { data, isLoading, error, refetch } = useCrowdfundingDashboard()

  const { data: cashflows } = useQuery<CashflowMonth[]>({
    queryKey: [...queryKeys.crowdfunding.all, 'cashflow-schedule'],
    queryFn: crowdfundingApi.cashflowSchedule,
  })

  const syncCalendar = useMutation({
    mutationFn: crowdfundingApi.syncCalendar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.calendar.all })
    },
  })

  if (isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>
    )
  }

  if (error) {
    return <QueryErrorState error={error} onRetry={refetch} title="Impossible de charger le tableau de bord crowdfunding" />
  }

  const d = data

  if (!d || (d.active_count === 0 && d.completed_count === 0)) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-serif font-medium">Crowdfunding</h2>
          <p className="text-muted-foreground">
            Gérez vos investissements en crowdfunding immobilier et PME
          </p>
        </div>
        <EmptyState
          icon={Landmark}
          title="Aucun projet"
          description="Commencez par ajouter vos investissements en crowdfunding pour suivre leur performance et les intégrer à votre patrimoine global."
          action={
            <Button asChild>
              <Link to="/crowdfunding/projects">
                Ajouter un projet
                <ArrowRight className="h-4 w-4 ml-2" />
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-serif font-medium">Crowdfunding</h2>
          <p className="text-muted-foreground">
            Vue d'ensemble de vos investissements crowdfunding
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => syncCalendar.mutate()}
            disabled={syncCalendar.isPending}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${syncCalendar.isPending ? 'animate-spin' : ''}`} />
            {syncCalendar.isPending ? 'Synchronisation…' : 'Sync Calendrier'}
          </Button>
          <Button asChild>
            <Link to="/crowdfunding/projects">Mes Projets</Link>
          </Button>
        </div>
      </div>

      <OverviewKpis dashboard={d} />

      <div className="grid gap-6 lg:grid-cols-2">
        <PlatformBreakdownCard dashboard={d} />
        <StatusOverviewCard dashboard={d} />
      </div>

      <CashflowCard cashflows={cashflows ?? []} />

      {d.projects.length > 0 && <RecentProjectsCard projects={d.projects} />}
    </div>
  )
}
