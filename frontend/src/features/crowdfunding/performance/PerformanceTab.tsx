import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { SkeletonStatCard } from '@/components/ui/skeleton'
import QueryErrorState from '@/components/ui/query-error-state'
import { queryKeys } from '@/lib/queryKeys'
import { crowdfundingApi } from '../api'
import type { CrowdfundingPerformanceItem, CrowdfundingTaxReport } from '../types'
import PerformanceSummary from './PerformanceSummary'
import InterestChart from './InterestChart'
import ProjectDetailTable from './ProjectDetailTable'
import TaxReportCard from './TaxReportCard'

const CURRENT_YEAR = new Date().getFullYear()
const TAX_YEARS = Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - i)

export default function PerformanceTab() {
  const { data, isLoading, error, refetch } = useQuery<{ projects: CrowdfundingPerformanceItem[] }>({
    queryKey: queryKeys.crowdfunding.performance,
    queryFn: crowdfundingApi.performance,
  })

  const [taxYear, setTaxYear] = useState(CURRENT_YEAR)
  const { data: taxReport, isLoading: isTaxLoading } = useQuery<CrowdfundingTaxReport>({
    queryKey: [...queryKeys.crowdfunding.all, 'tax-report', taxYear],
    queryFn: () => crowdfundingApi.taxReport(taxYear),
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
    return <QueryErrorState error={error} onRetry={refetch} title="Impossible de charger la performance" />
  }

  const projects = data?.projects || []

  if (projects.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-3xl font-serif font-medium">Performance Crowdfunding</h2>
          <p className="text-muted-foreground">Aucun projet à analyser</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-serif font-medium">Performance Crowdfunding</h2>
        <p className="text-muted-foreground">
          Suivi des rendements projetés vs réalisés
        </p>
      </div>

      <PerformanceSummary projects={projects} />

      <InterestChart projects={projects} />

      <ProjectDetailTable projects={projects} />

      <TaxReportCard
        taxYear={taxYear}
        taxYears={TAX_YEARS}
        onYearChange={setTaxYear}
        taxReport={taxReport}
        isLoading={isTaxLoading}
      />
    </div>
  )
}
