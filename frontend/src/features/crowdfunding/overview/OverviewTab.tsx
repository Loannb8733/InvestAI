import type { ReactNode } from 'react'
import EmptyState from '@/components/ui/empty-state'
import { SkeletonStatCard } from '@/components/ui/skeleton'
import { Landmark, ArrowRight, RefreshCw } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import QueryErrorState from '@/components/ui/query-error-state'
import { useCrowdfundingDashboard } from '../queries'
import { PROJECTS_TAB } from '../useCrowdfundingAddress'
import { projectCount } from './counts'
import { useCashflowSchedule, useSyncCalendar } from './queries'
import OverviewKpis from './OverviewKpis'
import PlatformBreakdownCard from './PlatformBreakdownCard'
import StatusOverviewCard from './StatusOverviewCard'
import CashflowCard from './CashflowCard'
import RecentProjectsCard from './RecentProjectsCard'

function Loading() {
  return (
    <div aria-busy="true" className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <span className="sr-only">Chargement de la vue d’ensemble…</span>
      <SkeletonStatCard />
      <SkeletonStatCard />
      <SkeletonStatCard />
      <SkeletonStatCard />
    </div>
  )
}

function Header({ subtitle, children }: { subtitle: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h2 className="text-3xl font-serif font-medium">Vue d’ensemble</h2>
        <p className="text-muted-foreground">{subtitle}</p>
      </div>
      {children}
    </div>
  )
}

export default function OverviewTab() {
  const { data, isLoading, isError, isFetching, refetch } = useCrowdfundingDashboard()
  const cashflows = useCashflowSchedule()
  const syncCalendar = useSyncCalendar()

  if (isLoading) return <Loading />

  if (isError && !data) {
    return (
      <QueryErrorState
        onRetry={refetch}
        busy={isFetching}
        title="Impossible de charger le tableau de bord crowdfunding"
        description="Ton tableau de bord n’a pas pu être chargé. Réessaie dans un instant."
      />
    )
  }

  if (!data || projectCount(data) === 0) {
    return (
      <div className="space-y-6">
        <Header subtitle="Tes investissements en crowdfunding immobilier et PME" />
        <EmptyState
          icon={Landmark}
          title="Aucun projet"
          description="Ajoute tes investissements en crowdfunding pour suivre leur performance et les intégrer à ton patrimoine global."
          action={
            <Button asChild>
              <Link to={PROJECTS_TAB}>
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
      <Header subtitle="Tes investissements en crowdfunding immobilier et PME">
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => syncCalendar.mutate()} disabled={syncCalendar.isPending}>
            <RefreshCw className={`h-4 w-4 mr-2 ${syncCalendar.isPending ? 'animate-spin' : ''}`} />
            {syncCalendar.isPending ? 'Synchronisation…' : 'Synchroniser le calendrier'}
          </Button>
          <Button asChild>
            <Link to={PROJECTS_TAB}>Mes projets</Link>
          </Button>
        </div>
      </Header>

      <OverviewKpis dashboard={data} />

      <div className="grid gap-6 lg:grid-cols-2">
        <PlatformBreakdownCard dashboard={data} />
        <StatusOverviewCard dashboard={data} />
      </div>

      <CashflowCard schedule={cashflows} />

      {data.projects.length > 0 && <RecentProjectsCard projects={data.projects} />}
    </div>
  )
}
