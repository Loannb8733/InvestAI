import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import StatCard from '@/components/ui/stat-card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { formatCurrency } from '@/lib/utils'
import { TrendingUp, AlertTriangle, CheckCircle2, Percent } from 'lucide-react'
import type { CrowdfundingPerformanceItem } from '../types'
import { formatPercent } from './format'

export default function PerformanceSummary({ projects }: { projects: CrowdfundingPerformanceItem[] }) {
  const totalInvested = projects.reduce((s, p) => s + p.invested_amount, 0)
  const totalProjectedGross = projects.reduce((s, p) => s + (p.projected_interest_gross ?? 0), 0)
  const totalInterestEarned = projects.reduce((s, p) => s + (p.interest_earned ?? 0), 0)
  const onTrackCount = projects.filter((p) => p.on_track && p.status === 'active').length
  const activeCount = projects.filter((p) => p.status === 'active').length

  const xirrProjects = projects.filter((p) => p.realized_xirr !== null)
  const xirrWeight = xirrProjects.reduce((s, p) => s + p.invested_amount, 0)
  const weightedXirr =
    xirrWeight > 0
      ? xirrProjects.reduce((s, p) => s + p.invested_amount * (p.realized_xirr ?? 0), 0) /
        xirrWeight
      : null
  const weightedContractualRate =
    totalInvested > 0
      ? projects.reduce((s, p) => s + p.invested_amount * p.annual_rate, 0) / totalInvested
      : null

  return (
    <SpotlightGroup className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        className="spot-card"
        label="XIRR moyen pondéré"
        tooltip="Rendement annualisé des flux réellement encaissés, CRD en valeur terminale ; les retards le dégradent. Pondéré par les montants investis (projets avec XIRR calculable)."
        icon={Percent}
        value={weightedXirr}
        format={formatPercent}
        hint={
          weightedContractualRate !== null ? (
            <>vs taux contractuel moyen {formatPercent(weightedContractualRate)}</>
          ) : undefined
        }
      />
      <StatCard
        className="spot-card"
        label="Intérêts Projetés (bruts)"
        icon={TrendingUp}
        value={totalProjectedGross}
        format={formatCurrency}
        hint={<>bruts de fiscalité · sur {formatCurrency(totalInvested)} investis</>}
      />
      <StatCard
        className="spot-card"
        label="Intérêts encaissés"
        tooltip="Seuls les intérêts sont du P&L — le capital remboursé (retour de principal) n'est pas compté ici."
        icon={CheckCircle2}
        value={totalInterestEarned}
        format={formatCurrency}
        hint={
          totalProjectedGross > 0
            ? `${((totalInterestEarned / totalProjectedGross) * 100).toFixed(0)}% des intérêts projetés (bruts)`
            : '—'
        }
      />
      <Card elevation="raised" className="spot-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Projets On Track</CardTitle>
          {onTrackCount === activeCount ? (
            <CheckCircle2 className="h-4 w-4 text-gain" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-warning" />
          )}
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-serif font-medium">
            {onTrackCount}/{activeCount}
          </div>
          <p className="text-xs text-muted-foreground">
            {onTrackCount === activeCount
              ? 'Tous les projets actifs sont à jour'
              : `${activeCount - onTrackCount} projet(s) en retard`}
          </p>
        </CardContent>
      </Card>
    </SpotlightGroup>
  )
}
