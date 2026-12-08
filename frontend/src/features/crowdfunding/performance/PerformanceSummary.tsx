import StatCard from '@/components/ui/stat-card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { counted, formatPercent } from '@/lib/utils'
import { TrendingUp, AlertTriangle, CheckCircle2, Percent } from 'lucide-react'
import KpiCard from '../KpiCard'
import type { CrowdfundingPerformanceItem } from '../types'
import { useMoney } from '../useMoney'
import { formatXirr } from './format'

const weighted = (projects: CrowdfundingPerformanceItem[], value: (p: CrowdfundingPerformanceItem) => number) => {
  const weight = projects.reduce((s, p) => s + p.invested_amount, 0)
  return weight > 0 ? projects.reduce((s, p) => s + p.invested_amount * value(p), 0) / weight : null
}

function onTrackHint(active: number, onTrack: number) {
  if (active === 0) return 'aucun projet actif'
  if (onTrack === active) return 'Tous les projets actifs sont à jour'
  return counted(active - onTrack, 'projet en retard', 'projets en retard')
}

export default function PerformanceSummary({ projects }: { projects: CrowdfundingPerformanceItem[] }) {
  const { money } = useMoney()
  const totalInvested = projects.reduce((s, p) => s + p.invested_amount, 0)
  const totalProjectedGross = projects.reduce((s, p) => s + (p.projected_interest_gross ?? 0), 0)
  const totalInterestEarned = projects.reduce((s, p) => s + (p.interest_earned ?? 0), 0)
  const activeCount = projects.filter((p) => p.status === 'active').length
  const onTrackCount = projects.filter((p) => p.on_track && p.status === 'active').length

  const xirrProjects = projects.filter((p) => p.realized_xirr !== null)
  const weightedXirr = weighted(xirrProjects, (p) => p.realized_xirr ?? 0)
  const weightedContractualRate = weighted(xirrProjects, (p) => p.annual_rate)
  const allOnTrack = activeCount > 0 && onTrackCount === activeCount

  return (
    <SpotlightGroup className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        className="spot-card"
        label="XIRR moyen pondéré"
        tooltip="Rendement annualisé des flux réellement encaissés, CRD en valeur terminale ; les retards le dégradent. Pondéré par les montants investis (projets avec XIRR calculable)."
        icon={Percent}
        value={weightedXirr}
        format={formatXirr}
        hint={
          weightedContractualRate !== null
            ? `vs taux contractuel moyen ${formatXirr(weightedContractualRate)}`
            : 'aucun projet n’a encore de XIRR calculable'
        }
      />
      <StatCard
        className="spot-card"
        label="Intérêts projetés (bruts)"
        icon={TrendingUp}
        value={totalProjectedGross}
        format={money}
        hint={<>bruts de fiscalité · sur {money(totalInvested)} investis</>}
      />
      <StatCard
        className="spot-card"
        label="Intérêts encaissés"
        tooltip="Seuls les intérêts sont du P&L — le capital remboursé (retour de principal) n'est pas compté ici."
        icon={CheckCircle2}
        value={totalInterestEarned}
        format={money}
        hint={
          totalProjectedGross > 0
            ? `${formatPercent((totalInterestEarned / totalProjectedGross) * 100, 0)} des intérêts projetés (bruts)`
            : '—'
        }
      />
      <KpiCard
        label="Projets dans les temps"
        icon={allOnTrack || activeCount === 0 ? CheckCircle2 : AlertTriangle}
        iconClass={allOnTrack || activeCount === 0 ? 'text-gain' : 'text-warning'}
        value={activeCount > 0 ? `${onTrackCount}/${activeCount}` : '—'}
      >
        {onTrackHint(activeCount, onTrackCount)}
      </KpiCard>
    </SpotlightGroup>
  )
}
