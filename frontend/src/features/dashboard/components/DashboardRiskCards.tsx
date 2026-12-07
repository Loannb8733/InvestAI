import { Card, CardContent } from '@/components/ui/card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { formatCurrency } from '@/lib/utils'
import { pct } from '../labels'
import {
  Activity,
  Zap,
  TrendingDown as TrendDown,
  ShieldAlert,
} from 'lucide-react'
import { type DisplayThresholds, DEFAULT_DISPLAY_THRESHOLDS } from '@/types'
import type { RiskMetrics } from '../types'
import MetricTooltip from './MetricTooltip'

interface DashboardRiskCardsProps {
  riskMetrics: RiskMetrics | undefined
  thresholds?: DisplayThresholds
  periodLabel?: string
  privacyMode?: boolean
}

export default function DashboardRiskCards({ riskMetrics, thresholds, periodLabel, privacyMode }: DashboardRiskCardsProps) {
  const st = thresholds?.sharpe ?? DEFAULT_DISPLAY_THRESHOLDS.sharpe
  if (!riskMetrics) return null
  const sharpe = riskMetrics.sharpe_ratio
  const sharpeClass = sharpe === null ? '' : sharpe >= st.good ? 'text-gain' : sharpe >= st.neutral ? 'text-warning' : 'text-loss'
  const sharpeLabel = sharpe === null ? '3 mois minimum' : sharpe >= st.good ? 'Bon' : sharpe >= st.neutral ? 'Moyen' : 'Faible'
  return (
    <SpotlightGroup className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      <Card elevation="raised" className="spot-card">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <MetricTooltip content="Mesure de la dispersion des rendements. Plus la volatilité est élevée, plus le risque est important."><p className="text-sm text-muted-foreground">Volatilité</p></MetricTooltip>
              <p className="text-xl font-bold">{pct(riskMetrics.volatility)}</p>
              <p className="text-xs text-muted-foreground">annualisée {periodLabel ? `(sur ${periodLabel})` : ''}</p>
            </div>
            <Activity className="h-8 w-8 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
      <Card elevation="raised" className="spot-card">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <MetricTooltip content="Rendement ajusté au risque. >1 = bon, >2 = très bon, <0 = mauvais"><p className="text-sm text-muted-foreground">Ratio de Sharpe</p></MetricTooltip>
              <p className={`text-xl font-bold ${sharpeClass}`}>{sharpe === null ? '—' : sharpe.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              <p className="text-xs text-muted-foreground">{sharpeLabel}</p>
            </div>
            <Zap className="h-8 w-8 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
      <Card elevation="raised" className="spot-card">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <MetricTooltip content="Perte maximale historique entre un pic et un creux. Mesure le pire scénario passé."><p className="text-sm text-muted-foreground">Max Drawdown</p></MetricTooltip>
              <p className="text-xl font-bold text-loss">-{pct(riskMetrics.max_drawdown.max_drawdown_percent)}</p>
              <p className="text-xs text-muted-foreground">pire baisse {periodLabel ? `(${periodLabel})` : ''}</p>
            </div>
            <TrendDown className="h-8 w-8 text-loss" />
          </div>
        </CardContent>
      </Card>
      <Card elevation="raised" className="spot-card">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <MetricTooltip content={`Perte potentielle maximale avec ${pct(riskMetrics.var_95.confidence_level * 100, 0)} de confiance sur 1 jour.`}><p className="text-sm text-muted-foreground">VaR 95 %</p></MetricTooltip>
              <p className="text-xl font-bold text-warning">{privacyMode ? '••••••' : formatCurrency(riskMetrics.var_95.var_amount)}</p>
              <p className="text-xs text-muted-foreground">soit {pct(riskMetrics.var_95.var_percent)}</p>
            </div>
            <ShieldAlert className="h-8 w-8 text-warning" />
          </div>
        </CardContent>
      </Card>
    </SpotlightGroup>
  )
}
