import { BarChart3, Target } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { formatPercent } from '@/lib/utils'
import { pct, type Money } from '../labels'
import type { AdvancedMetrics } from '../types'
import MetricTooltip from './MetricTooltip'

export default function RoiConcentrationCards({ advanced, money }: { advanced: AdvancedMetrics; money: Money }) {
  const { concentration, roi_annualized: roi } = advanced
  return (
    <SpotlightGroup className="grid gap-4 md:grid-cols-3">
      <Card elevation="raised" className="spot-card">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <MetricTooltip content="Retour sur investissement projeté sur une année complète."><p className="text-sm text-muted-foreground">ROI Annualisé</p></MetricTooltip>
              <p className={`text-xl font-bold ${(roi ?? 0) >= 0 ? 'text-gain' : 'text-loss'}`}>{roi != null ? formatPercent(roi) : '—'}</p>
            </div>
            <BarChart3 className="h-8 w-8 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
      <Card elevation="raised" className="spot-card">
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <MetricTooltip content="Indice de Herfindahl-Hirschman. Mesure la concentration du portefeuille. <1500 = diversifié, 1500-2500 = modéré, >2500 = concentré"><p className="text-sm text-muted-foreground">Concentration (HHI)</p></MetricTooltip>
              <p className={`text-xl font-bold ${concentration.is_concentrated ? 'text-loss' : 'text-gain'}`}>{concentration.hhi.toFixed(0)}</p>
              <p className="text-xs text-muted-foreground">{concentration.interpretation}</p>
            </div>
            <Target className="h-8 w-8 text-muted-foreground" />
          </div>
        </CardContent>
      </Card>
      <Card elevation="raised" className="spot-card">
        <CardContent className="pt-6">
          <div>
            <MetricTooltip content="Simulation de l'impact d'une correction de marché sur votre portefeuille."><p className="text-sm text-muted-foreground mb-2">Scénarios de baisse</p></MetricTooltip>
            <div className="space-y-2">
              {advanced.stress_tests.map((test) => (
                <div key={test.scenario_name} className="flex justify-between items-center">
                  <span className="text-sm">{`Correction de -${pct(test.potential_loss_percent, 0)}`}</span>
                  <span className="text-sm font-medium text-loss">{money(test.potential_loss)}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </SpotlightGroup>
  )
}
