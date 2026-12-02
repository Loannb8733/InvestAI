import { Button } from '@/components/ui/button'
import EmptyState from '@/components/ui/empty-state'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { percent } from '@/shared/lib/numberFormat'
import { BarChart3, Gauge } from 'lucide-react'
import type { SignalsData } from '../useSignalsData'
import ConfidenceBadge from './ConfidenceBadge'
import ModelAccuracySection from './ModelAccuracySection'
import PortfolioForecastCard from './PortfolioForecastCard'
import PredictionListView from './PredictionListView'

function HorizonSelect({ pd }: { pd: SignalsData }) {
  return (
    <div className="flex items-center justify-end gap-2 flex-wrap">
      <ConfidenceBadge accuracy={pd.modelAccuracy} />
      <Select value={pd.daysAhead.toString()} onValueChange={(v) => pd.setDaysAhead(parseInt(v))}>
        <SelectTrigger className="w-44" aria-label="Horizon de projection">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="7">7j — Court terme</SelectItem>
          <SelectItem value="14">14j — Moyen terme</SelectItem>
          <SelectItem value="30">30j — Tendance</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}

function BacktestSummary({ pd }: { pd: SignalsData }) {
  const { mape, backtestHitRate } = pd.modelAccuracy
  if (mape == null && backtestHitRate == null) return null
  return (
    <div className="rounded-lg border bg-muted/40 p-3 flex items-center gap-2 text-sm">
      <Gauge className="h-4 w-4 text-primary shrink-0" />
      <span>
        Précision du modèle (backtest {pd.daysAhead}j) :
        {mape != null && <> MAPE {percent(mape, 1)}</>}
        {mape != null && backtestHitRate != null && ' · '}
        {backtestHitRate != null && <>direction correcte {percent(backtestHitRate, 0)}</>}
      </span>
    </div>
  )
}

export default function ProjectionsSection({ pd }: { pd: SignalsData }) {
  const { predictions } = pd

  if (pd.predictionsError) {
    return (
      <div className="space-y-4">
        <HorizonSelect pd={pd} />
        <EmptyState
          variant="error"
          icon={BarChart3}
          title="Impossible de charger les projections"
          description="Le serveur n'a pas répondu. Réessayez dans un instant."
          action={<Button variant="outline" size="sm" onClick={pd.retryPredictions}>Réessayer</Button>}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <HorizonSelect pd={pd} />
      <PortfolioForecastCard summary={pd.summary} daysAhead={pd.daysAhead} />
      <BacktestSummary pd={pd} />
      {predictions && predictions.length > 0 ? (
        <>
          <PredictionListView pd={pd} predictions={predictions} />
          <ModelAccuracySection report={pd.accuracyReport} loading={pd.loadingBacktest} />
        </>
      ) : (
        <EmptyState
          icon={BarChart3}
          title="Pas encore de projection"
          description="Ajoutez des actifs à votre portefeuille pour que l'analyse statistique puisse dessiner les scénarios à venir."
        />
      )}
    </div>
  )
}
