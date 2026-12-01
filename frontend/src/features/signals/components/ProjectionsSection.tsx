import EmptyState from '@/components/ui/empty-state'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { BarChart3, Gauge } from 'lucide-react'
import type { SignalsData } from '../useSignalsData'
import ConfidenceBadge from './ConfidenceBadge'
import ModelAccuracySection from './ModelAccuracySection'
import PortfolioForecastCard from './PortfolioForecastCard'
import PredictionListView from './PredictionListView'

export default function ProjectionsSection({ pd }: { pd: SignalsData }) {
  const { daysAhead, setDaysAhead, predictions, summary, modelAccuracy } = pd

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-end gap-2 flex-wrap">
        <ConfidenceBadge accuracy={modelAccuracy} />
        <Select value={daysAhead.toString()} onValueChange={(v) => setDaysAhead(parseInt(v))}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">7j — Court terme</SelectItem>
            <SelectItem value="14">14j — Moyen terme</SelectItem>
            <SelectItem value="30">30j — Tendance</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <PortfolioForecastCard summary={summary} daysAhead={daysAhead} />

      {(modelAccuracy.mape != null || modelAccuracy.backtestHitRate != null) && (
        <div className="rounded-lg border bg-muted/40 p-3 flex items-center gap-2 text-sm">
          <Gauge className="h-4 w-4 text-primary shrink-0" />
          <span>
            Précision du modèle (backtest {daysAhead}j) :
            {modelAccuracy.mape != null && <> MAPE {modelAccuracy.mape.toFixed(1)} %</>}
            {modelAccuracy.mape != null && modelAccuracy.backtestHitRate != null && ' · '}
            {modelAccuracy.backtestHitRate != null && <>direction correcte {modelAccuracy.backtestHitRate.toFixed(0)} %</>}
          </span>
        </div>
      )}

      {predictions && predictions.length > 0 ? (
        <>
          <PredictionListView pd={pd} predictions={predictions} />
          <ModelAccuracySection report={pd.accuracyReport} loading={pd.loadingBacktest} />
        </>
      ) : (
        <EmptyState
          icon={BarChart3}
          title="Pas encore de projection"
          description="Ajoute des actifs à ton portefeuille pour que l'analyse statistique puisse dessiner les scénarios à venir."
        />
      )}
    </div>
  )
}
