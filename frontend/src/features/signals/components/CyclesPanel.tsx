import { Card, CardContent } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'
import type { MarketCycle } from '../types'
import { AssetRegimesCard, CycleAdviceCard, MarketIndicatorsCard } from './CycleDetailCards'
import CycleOverviewRow from './CycleOverviewRow'
import PivotDiagnosticRow from './PivotDiagnosticRow'
import TopBottomCard from './TopBottomCard'

interface CyclesPanelProps {
  marketCycle: MarketCycle | undefined
  loadingCycle: boolean
}

export default function CyclesPanel({ marketCycle, loadingCycle }: CyclesPanelProps) {
  if (loadingCycle) {
    return (
      <div className="flex items-center justify-center h-48">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  if (!marketCycle) {
    return (
      <Card>
        <CardContent className="py-8 text-center">
          <p className="text-muted-foreground">Impossible de charger l'analyse de cycle</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-4">
      <CycleOverviewRow marketCycle={marketCycle} />
      <PivotDiagnosticRow marketCycle={marketCycle} />
      {marketCycle.top_bottom_estimates && <TopBottomCard estimates={marketCycle.top_bottom_estimates} />}
      {marketCycle.market_signals.length > 0 && <MarketIndicatorsCard signals={marketCycle.market_signals} />}
      {marketCycle.per_asset.length > 0 && <AssetRegimesCard assets={marketCycle.per_asset} />}
      {marketCycle.cycle_advice.length > 0 && <CycleAdviceCard advice={marketCycle.cycle_advice} />}
    </div>
  )
}
