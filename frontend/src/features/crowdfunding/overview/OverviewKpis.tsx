import StatCard from '@/components/ui/stat-card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { counted, formatPercent } from '@/lib/utils'
import { Landmark, TrendingUp, Clock, AlertTriangle, CheckCircle2, Wallet, Banknote, Gift } from 'lucide-react'
import KpiCard from '../KpiCard'
import type { CrowdfundingDashboard } from '../types'
import { useMoney } from '../useMoney'
import { projectCount } from './counts'

function maturityStatus(d: CrowdfundingDashboard) {
  const late = [
    d.delayed_count > 0 ? counted(d.delayed_count, 'projet en retard', 'projets en retard') : null,
    d.defaulted_count > 0 ? counted(d.defaulted_count, 'projet en défaut', 'projets en défaut') : null,
  ].filter(Boolean)
  return late.length > 0 ? <span className="text-warning">{late.join(' · ')}</span> : 'Tous les projets sont à jour'
}

export default function OverviewKpis({ dashboard: d }: { dashboard: CrowdfundingDashboard }) {
  const { money } = useMoney()
  const hasNet = d.total_interest_net != null

  return (
    <SpotlightGroup className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        className="spot-card"
        label="Total investi"
        icon={Landmark}
        value={d.total_invested}
        format={money}
        hint={<>sur {counted(projectCount(d), 'projet', 'projets')}</>}
      />
      {hasNet ? (
        <StatCard
          className="spot-card"
          label="Intérêts nets encaissés"
          tooltip={`Ce que tu as réellement touché, net des prélèvements à la source (IR + CSG). Base imposable brute : ${money(d.total_interest_received)} (déclarée au 2086). Le capital remboursé n'est pas un gain.`}
          icon={TrendingUp}
          value={d.total_interest_net}
          format={money}
          hint={<>brut : {money(d.total_interest_received)} · net de prélèvements</>}
        />
      ) : (
        <StatCard
          className="spot-card"
          label="Intérêts bruts encaissés"
          tooltip="Base imposable brute, déclarée au 2086. Le net de prélèvements n'est pas encore connu. Le capital remboursé n'est pas un gain."
          icon={TrendingUp}
          value={d.total_interest_received}
          format={money}
          hint="avant prélèvements à la source"
        />
      )}
      <StatCard
        className="spot-card"
        label="Capital remboursé"
        icon={Banknote}
        value={d.total_capital_repaid}
        format={money}
        hint="retour de principal — pas un gain"
      />
      <StatCard
        className="spot-card"
        label="Capital restant dû"
        tooltip="La valeur réelle de la poche crowdfunding : principal encore investi, hors projets en défaut."
        icon={Wallet}
        value={d.capital_outstanding}
        format={money}
        hint="hors projets en défaut"
      />
      <StatCard
        className="spot-card"
        label="Rendement projeté / an"
        icon={TrendingUp}
        value={d.projected_annual_interest}
        format={money}
        hint={<>brut de fiscalité · taux moyen pondéré : {formatPercent(d.weighted_average_rate, 1)}</>}
      />
      <StatCard
        className="spot-card"
        label="Total reçu"
        icon={CheckCircle2}
        value={d.total_received}
        format={money}
        hint="brut, capital + intérêts"
      />
      {(d.total_referral ?? 0) > 0 && (
        <StatCard
          className="spot-card"
          label="Parrainage & bonus"
          tooltip="Bonus de parrainage / plateforme encaissés — comptés à part : ni intérêts du projet, ni capital, exclus du XIRR et du rapport fiscal des intérêts."
          icon={Gift}
          value={d.total_referral ?? 0}
          format={money}
          hint="hors intérêts et capital"
        />
      )}
      {d.defaulted_outstanding > 0 && (
        <KpiCard label="Exposé en défaut" icon={AlertTriangle} iconClass="text-loss" value={money(d.defaulted_outstanding)} valueClass="text-loss">
          principal restant dû sur {counted(d.defaulted_count, 'projet en défaut', 'projets en défaut')}
        </KpiCard>
      )}
      <KpiCard
        label="Prochaine échéance"
        icon={Clock}
        iconClass="text-muted-foreground"
        value={d.next_maturity ? new Date(d.next_maturity).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }) : '—'}
      >
        {maturityStatus(d)}
      </KpiCard>
    </SpotlightGroup>
  )
}
