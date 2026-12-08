import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, BarChart3 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/empty-state'
import { SkeletonStatCard } from '@/components/ui/skeleton'
import QueryErrorState from '@/components/ui/query-error-state'
import type { CrowdfundingPerformanceItem } from '../types'
import { PROJECTS_TAB } from '../useCrowdfundingAddress'
import { usePerformance, useTaxReport } from './queries'
import PerformanceSummary from './PerformanceSummary'
import InterestChart from './InterestChart'
import ProjectDetailTable from './ProjectDetailTable'
import TaxReportCard from './TaxReportCard'

function taxYears(projects: CrowdfundingPerformanceItem[], current: number) {
  const starts = projects.flatMap((p) => (p.start_date ? [Number(p.start_date.slice(0, 4))] : []))
  const first = Math.min(current, ...starts)
  return Array.from({ length: current - first + 1 }, (_, i) => current - i)
}

function Title({ subtitle }: { subtitle: string }) {
  return (
    <div>
      <h2 className="text-3xl font-serif font-medium">Performance Crowdfunding</h2>
      <p className="text-muted-foreground">{subtitle}</p>
    </div>
  )
}

export default function PerformanceTab() {
  const currentYear = new Date().getFullYear()
  const { data, isLoading, isError, isFetching, refetch } = usePerformance()
  const projects = data?.projects ?? []
  const [chosenYear, setChosenYear] = useState<number | null>(null)
  const taxYear = chosenYear ?? currentYear
  const taxReport = useTaxReport(taxYear, projects.length > 0)

  if (isLoading) {
    return (
      <div aria-busy="true" className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <span className="sr-only">Chargement de la performance…</span>
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
        <SkeletonStatCard />
      </div>
    )
  }

  if (isError && !data) {
    return (
      <QueryErrorState
        onRetry={refetch}
        busy={isFetching}
        title="Impossible de charger la performance"
        description="Ta performance n’a pas pu être chargée. Réessaie dans un instant."
      />
    )
  }

  if (projects.length === 0) {
    return (
      <div className="space-y-6">
        <Title subtitle="Suivi des rendements projetés et réalisés" />
        <EmptyState
          icon={BarChart3}
          title="Aucun projet à analyser"
          description="Ajoute tes projets de crowdfunding pour suivre leurs rendements."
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
      <Title subtitle="Suivi des rendements projetés vs réalisés" />
      <PerformanceSummary projects={projects} />
      <InterestChart projects={projects} />
      <ProjectDetailTable projects={projects} />
      <TaxReportCard
        taxYear={taxYear}
        taxYears={taxYears(projects, currentYear)}
        onYearChange={setChosenYear}
        report={taxReport}
      />
    </div>
  )
}
