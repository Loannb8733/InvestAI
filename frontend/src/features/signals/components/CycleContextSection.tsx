import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Bell, Brain } from 'lucide-react'
import type { SignalsData } from '../useSignalsData'
import CyclesPanel from './CyclesPanel'
import { FearGreedGauge } from './Gauges'
import MarketEventsCard from './MarketEventsCard'
import PostureSuggestionCard from './PostureSuggestionCard'
import UnifiedAlertsCard from './UnifiedAlertsCard'

const SENTIMENT_LABELS: Record<string, string> = { bullish: 'Haussier', bearish: 'Baissier', neutral: 'Neutre' }
const PHASE_LABELS: Record<string, string> = {
  markup: 'Expansion', markdown: 'Contraction', accumulation: 'Accumulation', distribution: 'Distribution',
}

function sentimentVariant(sentiment: string | undefined) {
  if (sentiment === 'bullish') return 'default'
  if (sentiment === 'bearish') return 'destructive'
  return 'secondary'
}

function SentimentCard({ pd }: { pd: SignalsData }) {
  const { sentiment, sentimentError, dt, totalAlerts, highAlerts } = pd
  const overall = sentiment?.overall_sentiment
  const phase = sentiment?.market_phase ?? ''
  return (
    <Card elevation="raised">
      <CardContent className="pt-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            <span className="font-semibold">Sentiment marché</span>
          </div>
          {totalAlerts > 0 && (
            <Badge variant={highAlerts > 0 ? 'destructive' : 'secondary'} className="text-xs">
              <Bell className="h-3 w-3 mr-1" />
              {totalAlerts} {totalAlerts > 1 ? 'signaux' : 'signal'}
            </Badge>
          )}
        </div>
        {sentimentError ? (
          <p className="text-center text-sm text-muted-foreground py-4">Impossible de charger le sentiment</p>
        ) : (
          <>
            <div className="flex items-center justify-center">
              <FearGreedGauge value={sentiment?.fear_greed_index ?? 50} thresholds={dt.fear_greed} />
            </div>
            <div className="flex items-center justify-center gap-3 mt-3">
              <Badge variant={sentimentVariant(overall)}>
                {(overall && SENTIMENT_LABELS[overall]) ?? overall ?? 'N/A'}
              </Badge>
              <span className="text-sm text-muted-foreground">
                {PHASE_LABELS[phase] ?? phase}
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default function CycleContextSection({ pd }: { pd: SignalsData }) {
  return (
    <div className="space-y-4">
      <PostureSuggestionCard marketCycle={pd.marketCycle} />
      <div className="grid gap-4 lg:grid-cols-2">
        <SentimentCard pd={pd} />
        <MarketEventsCard />
      </div>
      <CyclesPanel marketCycle={pd.marketCycle} loadingCycle={pd.loadingCycle} />
      <UnifiedAlertsCard alerts={pd.unifiedAlerts} />
    </div>
  )
}
