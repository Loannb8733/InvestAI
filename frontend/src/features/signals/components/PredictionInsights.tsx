import { Badge } from '@/components/ui/badge'
import { Activity, ArrowDown, ArrowUp, Brain, Droplets, Layers } from 'lucide-react'
import { BAR_COLOR, REGIME_BADGE, REGIME_LABEL, sortedProbabilities } from '../regimes'
import { percent } from '@/shared/lib/numberFormat'
import type { AssetPrediction } from '../types'

type Explanation = NonNullable<AssetPrediction['explanations']>[number]
type RegimeInfo = NonNullable<AssetPrediction['regime_info']>

export function ExplanationsPanel({ explanations }: { explanations: Explanation[] }) {
  const maxImportance = Math.max(...explanations.map((e) => e.importance))
  return (
    <div className="mt-4 p-4 rounded-lg bg-muted/30 border">
      <div className="flex items-center gap-2 mb-3">
        <Brain className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">Facteurs clés de la prédiction</span>
      </div>
      <div className="space-y-2">
        {explanations.map((exp, i) => {
          const isUp = exp.direction === 'hausse'
          const barWidth = maxImportance > 0 ? (exp.importance / maxImportance) * 100 : 0
          return (
            <div key={i} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-28 shrink-0 truncate" title={exp.feature_name}>
                {exp.feature_name}
              </span>
              <div className="flex-1 h-2 rounded-full bg-muted overflow-hidden">
                <div className={`h-full rounded-full ${isUp ? 'bg-gain' : 'bg-loss'}`} style={{ width: `${barWidth}%` }} />
              </div>
              <div className="flex items-center gap-1 w-16 justify-end">
                {isUp ? <ArrowUp className="h-3 w-3 text-gain" /> : <ArrowDown className="h-3 w-3 text-loss" />}
                <span className={`text-xs font-medium ${isUp ? 'text-gain' : 'text-loss'}`}>
                  {exp.direction}
                </span>
              </div>
            </div>
          )
        })}
      </div>
      <p className="text-xs text-muted-foreground mt-2">
        Basé sur l'analyse SHAP du modèle XGBoost
      </p>
    </div>
  )
}

export function RegimeInfoPanel({ info }: { info: RegimeInfo }) {
  return (
    <div className="mt-4 p-4 rounded-lg bg-muted/30 border">
      <div className="flex items-center gap-2 mb-3">
        <Activity className="h-4 w-4 text-primary" />
        <span className="text-sm font-medium">Régime de marché</span>
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-3">
        <Badge className={REGIME_BADGE[info.dominant_regime] || REGIME_BADGE.neutral}>
          {REGIME_LABEL[info.dominant_regime] || info.dominant_regime}
        </Badge>
        <span className="text-xs text-muted-foreground">
          Confiance : {percent(info.confidence * 100, 0)}
        </span>
        {info.timeframe_alignment && (
          <Badge variant={info.timeframe_alignment === 'aligned' ? 'outline' : 'destructive'} className="text-xs gap-1">
            <Layers className="h-3 w-3" />
            {info.timeframe_alignment === 'aligned' ? 'Quotidien et hebdomadaire alignés' : 'Quotidien et hebdomadaire divergents'}
          </Badge>
        )}
        {info.weekly_regime && info.weekly_regime !== info.dominant_regime && (
          <span className="text-xs text-muted-foreground">
            Hebdomadaire : {REGIME_LABEL[info.weekly_regime] || info.weekly_regime}
          </span>
        )}
      </div>

      {info.probabilities && (
        <div className="space-y-1.5 mb-3">
          {sortedProbabilities(info.probabilities).map(([regime, prob]) => (
            <div key={regime} className="flex items-center gap-2">
              <span className="text-xs w-16 text-muted-foreground capitalize">{REGIME_LABEL[regime] || regime}</span>
              <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
                <div className={`h-full rounded-full ${BAR_COLOR[regime] || 'bg-gray-400'}`} style={{ width: `${(prob * 100).toFixed(0)}%` }} />
              </div>
              <span className="text-xs text-muted-foreground w-12 text-right">{percent(prob * 100, 0)}</span>
            </div>
          ))}
        </div>
      )}

      {info.note && <p className="text-xs text-muted-foreground">{info.note}</p>}

      {info.liquidity_warning && (
        <div className="mt-2 flex items-start gap-2 p-2 rounded bg-warning/10 border border-warning/20">
          <Droplets className="h-4 w-4 text-warning mt-0.5 shrink-0" />
          <p className="text-xs text-warning dark:text-warning">{info.liquidity_warning}</p>
        </div>
      )}
    </div>
  )
}
