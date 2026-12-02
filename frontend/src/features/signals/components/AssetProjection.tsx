import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency } from '@/lib/utils'
import { percent } from '@/shared/lib/numberFormat'
import { AlertTriangle, ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Minus, ShieldAlert, Target } from 'lucide-react'
import type { AssetPrediction } from '../types'
import type { SignalsData } from '../useSignalsData'
import { ExplanationsPanel, RegimeInfoPanel } from './PredictionInsights'
import ProjectionChart from './ProjectionChart'
import TrackRecordPanel from './TrackRecordPanel'

const ADJUSTED_REGIME: Record<string, string> = { bullish: 'haussier', bearish: 'baissier', top: 'sommet', bottom: 'creux' }

function strengthColor(strength: number, thresholds: SignalsData['dt']['trend_strength']) {
  if (strength > thresholds.strong) return 'bg-gain'
  if (strength > thresholds.moderate) return 'bg-warning'
  return 'bg-gray-400'
}

function PriceLine({ prediction, pd }: { prediction: AssetPrediction; pd: SignalsData }) {
  const up = prediction.change_percent >= 0
  return (
    <div className="flex flex-wrap items-center gap-4 mb-3">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Actuel :</span>
        <span className="font-bold">{formatCurrency(prediction.current_price)}</span>
        <span className="text-muted-foreground">→</span>
        <span className={`font-bold ${up ? 'text-gain' : 'text-loss'}`}>
          {formatCurrency(prediction.predicted_price)}
        </span>
        <span className={`text-xs ${up ? 'text-gain' : 'text-loss'}`}>
          ({percent(prediction.change_percent, 2, true)})
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground">Force :</span>
        <div className="w-16 h-2 rounded-full bg-muted overflow-hidden">
          <div
            className={`h-full rounded-full ${strengthColor(prediction.trend_strength, pd.dt.trend_strength)}`}
            style={{ width: `${Math.min(100, prediction.trend_strength)}%` }}
          />
        </div>
        <span className="text-xs font-medium">{percent(prediction.trend_strength, 0)}</span>
      </div>
    </div>
  )
}

function RegimeAdjustment({ info }: { info: NonNullable<AssetPrediction['regime_info']> }) {
  return (
    <div className="mb-3 flex items-start gap-2 p-3 rounded-lg bg-loss/10 border border-loss/20">
      <ShieldAlert className="h-5 w-5 text-loss mt-0.5 shrink-0" />
      <div>
        <p className="text-sm font-semibold text-loss dark:text-loss">
          Correction régime appliquée
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          Le régime de marché (
          {ADJUSTED_REGIME[info.dominant_regime] || info.dominant_regime}
          , confiance {percent(info.confidence * 100, 0)})
          contredit la prédiction des modèles. La projection a été ajustée de{' '}
          {percent((info.adjustment_factor ?? 0) * 100, 0)}
          vers une direction plus prudente.
        </p>
      </div>
    </div>
  )
}

function RealityToggle({ pd }: { pd: SignalsData }) {
  const { showReality, setShowReality, loadingBacktest, backtestData, verifiedPredictions } = pd
  return (
    <div className="flex items-center gap-3 mb-4">
      <Button variant={showReality ? 'default' : 'outline'} size="sm" onClick={() => setShowReality(!showReality)} className="gap-2">
        {loadingBacktest ? <Loader2 className="h-4 w-4 animate-spin" /> : showReality ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        {showReality ? 'Masquer la réalité' : 'Afficher la réalité'}
      </Button>
      {showReality && backtestData && (
        <div className="flex items-center gap-2">
          {backtestData.overall_mape != null && (
            <Badge variant={backtestData.needs_retraining ? 'destructive' : 'secondary'} className="text-xs">
              MAPE : {percent(backtestData.overall_mape, 1)}
            </Badge>
          )}
          {backtestData.overall_direction_accuracy != null && (
            <Badge variant="outline" className="text-xs">
              Direction : {percent(backtestData.overall_direction_accuracy, 0)}
            </Badge>
          )}
          {backtestData.needs_retraining && (
            <span className="text-xs text-loss font-medium">
              Modèle en cours de réentraînement
            </span>
          )}
        </div>
      )}
      {showReality && verifiedPredictions === 0 && (
        <span className="text-xs text-muted-foreground">Aucune prévision passée vérifiée pour cet actif</span>
      )}
    </div>
  )
}

function ModelsUsed({ prediction }: { prediction: AssetPrediction }) {
  const models = prediction.models_detail ?? []
  if (models.length === 0) {
    return (
      <div className="flex items-center gap-2 mb-4">
        <p className="text-xs text-muted-foreground">Modèle : {prediction.model_used}</p>
        {prediction.model_used === 'random_walk' && (
          <Badge variant="outline" className="text-xs text-warning border-warning/30">
            <AlertTriangle className="h-3 w-3 mr-1" />
            Données insuffisantes
          </Badge>
        )}
      </div>
    )
  }
  return (
    <div className="flex flex-wrap gap-2 mb-4">
      {[...models].sort((a, b) => b.weight_pct - a.weight_pct).map((m) => (
        <Badge key={m.name} variant="outline" className="text-xs gap-1">
          {m.name} {percent(m.weight_pct, 0)}
          {m.mape != null && <span className="text-muted-foreground ml-0.5">(MAPE {percent(m.mape, 1)})</span>}
          {m.trend === 'bullish' ? <ArrowUp className="h-3 w-3 text-gain" /> : m.trend === 'bearish' ? <ArrowDown className="h-3 w-3 text-loss" /> : <Minus className="h-3 w-3 text-gray-400" />}
        </Badge>
      ))}
    </div>
  )
}

function RealityLegend() {
  return (
    <div className="flex items-center justify-center gap-4 mt-2 text-xs text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <span className="w-4 h-0.5 bg-[oklch(var(--chart-3))] inline-block rounded" />
        Prix réel
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-4 h-0.5 bg-[oklch(var(--chart-5))] inline-block rounded" style={{ borderTop: '2px dashed oklch(var(--chart-5))', height: 0 }} />
        Prix prédit
      </span>
      <span className="flex items-center gap-1.5">
        <span className="w-4 h-0.5 bg-[oklch(var(--muted-foreground))] inline-block rounded" />
        Prédiction passée
      </span>
    </div>
  )
}

export default function AssetProjection({ pd, prediction }: { pd: SignalsData; prediction: AssetPrediction }) {
  return (
    <div className="mt-6 pt-6 border-t">
      <h4 className="font-medium mb-1">
        Projection {prediction.symbol} — {pd.daysAhead} jours
      </h4>
      <PriceLine prediction={prediction} pd={pd} />
      {prediction.models_agree === false && (
        <div className="mb-3 flex items-start gap-2 p-2 rounded bg-warning/10 border border-warning/20">
          <AlertTriangle className="h-4 w-4 text-warning mt-0.5 shrink-0" />
          <p className="text-xs text-warning dark:text-warning">
            Les modèles divergent sur la direction — fiabilité réduite
          </p>
        </div>
      )}
      {prediction.regime_info?.regime_price_adjustment && <RegimeAdjustment info={prediction.regime_info} />}
      <p className="text-sm text-muted-foreground mb-2">
        Support : {formatCurrency(prediction.support_level)} · Résistance : {formatCurrency(prediction.resistance_level)}
      </p>
      <RealityToggle pd={pd} />
      <ModelsUsed prediction={prediction} />
      <ProjectionChart prediction={prediction} points={pd.chartData} showSupportResistance={pd.showSupportResistance} showReality={pd.showReality} />
      {pd.showReality && <RealityLegend />}
      {prediction.recommendation && (
        <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/10">
          <div className="flex items-center gap-2 mb-2">
            <Target className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Recommandation</span>
          </div>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {prediction.recommendation}
          </p>
        </div>
      )}
      {prediction.explanations && prediction.explanations.length > 0 && <ExplanationsPanel explanations={prediction.explanations} />}
      {prediction.regime_info && <RegimeInfoPanel info={prediction.regime_info} />}
      <TrackRecordPanel symbol={prediction.symbol} />
    </div>
  )
}
