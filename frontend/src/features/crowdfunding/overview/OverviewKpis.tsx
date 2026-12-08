import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import StatCard from '@/components/ui/stat-card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { formatCurrency } from '@/lib/utils'
import { Landmark, TrendingUp, Clock, AlertTriangle, CheckCircle2, Wallet, Banknote, Gift } from 'lucide-react'
import type { CrowdfundingDashboard } from '../types'

export default function OverviewKpis({ dashboard: d }: { dashboard: CrowdfundingDashboard }) {
  const totalProjects =
    d.active_count + d.completed_count + d.delayed_count + d.defaulted_count + d.funding_count

  return (
    <SpotlightGroup className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        className="spot-card"
        label="Total Investi"
        icon={Landmark}
        value={d.total_invested}
        format={formatCurrency}
        hint={<>sur {totalProjects} projet(s)</>}
      />
      <StatCard
        className="spot-card"
        label="Intérêts nets encaissés"
        tooltip={`Ce que tu as réellement touché, net des prélèvements à la source (IR + CSG). Base imposable brute : ${formatCurrency(d.total_interest_received)} (déclarée au 2086). Le capital remboursé n'est pas un gain.`}
        icon={TrendingUp}
        value={d.total_interest_net ?? d.total_interest_received}
        format={formatCurrency}
        hint={<>brut : {formatCurrency(d.total_interest_received)} · net de prélèvements</>}
      />
      <StatCard
        className="spot-card"
        label="Capital remboursé"
        icon={Banknote}
        value={d.total_capital_repaid}
        format={formatCurrency}
        hint="retour de principal — pas un gain"
      />
      <StatCard
        className="spot-card"
        label="Capital restant dû"
        tooltip="La valeur réelle de la poche crowdfunding : principal encore investi, hors projets en défaut."
        icon={Wallet}
        value={d.capital_outstanding}
        format={formatCurrency}
        hint="hors projets en défaut"
      />
      <StatCard
        className="spot-card"
        label="Rendement Projeté / an"
        icon={TrendingUp}
        value={d.projected_annual_interest}
        format={formatCurrency}
        hint={<>brut de fiscalité · taux moyen pondéré : {d.weighted_average_rate.toFixed(1)}%</>}
      />
      <StatCard
        className="spot-card"
        label="Total Reçu"
        icon={CheckCircle2}
        value={d.total_received}
        format={formatCurrency}
        hint="brut, capital + intérêts"
      />
      {(d.total_referral ?? 0) > 0 && (
        <StatCard
          className="spot-card"
          label="Parrainage & bonus"
          tooltip="Bonus de parrainage / plateforme encaissés — comptés à part : ni intérêts du projet, ni capital, exclus du XIRR et du rapport fiscal des intérêts."
          icon={Gift}
          value={d.total_referral ?? 0}
          format={formatCurrency}
          hint="hors intérêts et capital"
        />
      )}
      {d.defaulted_outstanding > 0 && (
        <Card elevation="raised" className="spot-card">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Exposé en défaut</CardTitle>
            <AlertTriangle className="h-4 w-4 text-loss" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-medium text-loss">
              {formatCurrency(d.defaulted_outstanding)}
            </div>
            <p className="text-xs text-muted-foreground">
              principal restant dû sur {d.defaulted_count} projet(s) en défaut
            </p>
          </CardContent>
        </Card>
      )}
      <Card elevation="raised" className="spot-card">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Prochaine Échéance</CardTitle>
          <Clock className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-serif font-medium">
            {d.next_maturity
              ? new Date(d.next_maturity).toLocaleDateString('fr-FR', {
                  month: 'short',
                  year: 'numeric',
                })
              : '—'}
          </div>
          <p className="text-xs text-muted-foreground">
            {d.delayed_count > 0 && (
              <span className="text-warning">
                {d.delayed_count} projet(s) en retard
              </span>
            )}
            {d.delayed_count === 0 && 'Tous les projets sont à jour'}
          </p>
        </CardContent>
      </Card>
    </SpotlightGroup>
  )
}
