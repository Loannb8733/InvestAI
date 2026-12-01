import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { AlertTriangle, ChevronDown, ChevronUp, Minus, TrendingDown, TrendingUp } from 'lucide-react'
import type { AssetPrediction } from '../types'
import type { SignalsData } from '../useSignalsData'
import AssetProjection from './AssetProjection'
import { ReliabilityScore, VariationBar } from './PredictionIndicators'

function TrendIcon({ trend }: { trend: string }) {
  switch (trend?.toLowerCase()) {
    case 'bullish': return <TrendingUp className="h-4 w-4 text-gain" />
    case 'bearish': return <TrendingDown className="h-4 w-4 text-loss" />
    default: return <Minus className="h-4 w-4 text-warning" />
  }
}

function signalBadge(trend: string) {
  if (trend === 'bullish') return { variant: 'default' as const, label: 'Haussier' }
  if (trend === 'bearish') return { variant: 'destructive' as const, label: 'Baissier' }
  return { variant: 'secondary' as const, label: 'Neutre' }
}

function DegradedWarning() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" />
        </TooltipTrigger>
        <TooltipContent>
          <p className="text-xs">Données historiques insuffisantes — prédiction dégradée</p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

function PredictionRow({ pred, selected, onToggle }: { pred: AssetPrediction; selected: boolean; onToggle: () => void }) {
  const signal = signalBadge(pred.trend)
  return (
    <tr
      className={`border-b cursor-pointer transition-colors ${selected ? 'bg-primary/5' : 'hover:bg-muted/50'}`}
      onClick={onToggle}
    >
      <td className="py-3 px-4">
        <div className="flex items-center gap-2">
          <div>
            <p className="font-medium">{pred.symbol}</p>
            {pred.name && pred.name !== pred.symbol && (
              <p className="text-xs text-muted-foreground">{pred.name}</p>
            )}
          </div>
          {pred.model_used === 'random_walk' && <DegradedWarning />}
        </div>
      </td>
      <td className="py-3 px-4">
        <VariationBar percent={pred.change_percent} />
      </td>
      <td className="text-center py-3 px-4">
        <div className="flex items-center justify-center gap-2">
          <TrendIcon trend={pred.trend} />
          <Badge variant={signal.variant} className="text-xs">{signal.label}</Badge>
        </div>
      </td>
      <td className="py-3 px-4">
        <div className="flex justify-center">
          <ReliabilityScore
            reliabilityScore={pred.reliability_score}
            skillScore={pred.skill_score ?? 50}
            hitRate={pred.hit_rate}
            hitRateSignificant={pred.hit_rate_significant ?? false}
            hitRateN={pred.hit_rate_n_samples ?? 0}
            modelConfidence={pred.model_confidence ?? 'insufficient_history'}
          />
        </div>
      </td>
      <td className="py-3 px-4">
        {selected ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
      </td>
    </tr>
  )
}

export default function PredictionListView({ pd, predictions }: { pd: SignalsData; predictions: AssetPrediction[] }) {
  const { selectedAsset, setSelectedAsset, selectedPrediction, chartData } = pd
  return (
    <Card>
      <CardHeader>
        <CardTitle>Projections par actif</CardTitle>
        <CardDescription>Cliquez sur un actif pour voir la projection visuelle</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th scope="col" className="text-left py-3 px-4 font-medium">Actif</th>
                <th scope="col" className="text-left py-3 px-4 font-medium">Variation</th>
                <th scope="col" className="text-center py-3 px-4 font-medium">Signal</th>
                <th scope="col" className="text-center py-3 px-4 font-medium">Fiabilité</th>
                <th scope="col" className="w-8"></th>
              </tr>
            </thead>
            <tbody>
              {predictions.map((pred) => {
                const selected = selectedAsset === pred.symbol
                return (
                  <PredictionRow
                    key={pred.symbol}
                    pred={pred}
                    selected={selected}
                    onToggle={() => setSelectedAsset(selected ? null : pred.symbol)}
                  />
                )
              })}
            </tbody>
          </table>
        </div>
        {selectedPrediction && chartData.length > 0 && <AssetProjection pd={pd} prediction={selectedPrediction} />}
      </CardContent>
    </Card>
  )
}
