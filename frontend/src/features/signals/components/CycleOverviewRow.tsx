import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Activity, BarChart3, Repeat } from 'lucide-react'
import { REGIME_BADGE, REGIME_LABEL } from '../regimes'
import { percent } from '@/shared/lib/numberFormat'
import type { MarketCycle } from '../types'
import { CycleGauge } from './Gauges'
import ProbabilityBars from './ProbabilityBars'

function RegimeBadge({ regime }: { regime: string }) {
  return (
    <Badge className={REGIME_BADGE[regime] || REGIME_BADGE.neutral}>
      {REGIME_LABEL[regime] || regime}
    </Badge>
  )
}

function Unavailable() {
  return <p className="text-sm text-muted-foreground text-center py-4">Données indisponibles</p>
}

export default function CycleOverviewRow({ marketCycle }: { marketCycle: MarketCycle }) {
  const assetCount = marketCycle.per_asset.length
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Repeat className="h-4 w-4 text-primary" />
            Position dans le cycle
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CycleGauge position={marketCycle.cycle_position} />
          <div className="flex justify-center gap-3 mt-2">
            {marketCycle.fear_greed != null && (
              <span className="text-xs text-muted-foreground">
                Fear & Greed : <span className="font-medium">{marketCycle.fear_greed}</span>
              </span>
            )}
            {marketCycle.btc_dominance != null && (
              <span className="text-xs text-muted-foreground">
                Dominance BTC : <span className="font-medium">{percent(marketCycle.btc_dominance, 1)}</span>
              </span>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            Régime BTC (référence)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {marketCycle.market_regime ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <RegimeBadge regime={marketCycle.market_regime.dominant_regime} />
                <span className="text-xs text-muted-foreground">
                  Confiance : {percent(marketCycle.market_regime.confidence * 100, 0)}
                </span>
              </div>
              <ProbabilityBars probabilities={marketCycle.market_regime.probabilities} />
              <p className="text-xs text-muted-foreground">{marketCycle.market_regime.description}</p>
            </div>
          ) : (
            <Unavailable />
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-primary" />
            Régime portefeuille
          </CardTitle>
        </CardHeader>
        <CardContent>
          {marketCycle.portfolio_regime ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <RegimeBadge regime={marketCycle.portfolio_regime.dominant_regime} />
                <span className="text-xs text-muted-foreground">
                  {assetCount} actif{assetCount > 1 ? 's' : ''} analysé{assetCount > 1 ? 's' : ''}
                </span>
              </div>
              <ProbabilityBars probabilities={marketCycle.portfolio_regime.probabilities} />
            </div>
          ) : (
            <Unavailable />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
