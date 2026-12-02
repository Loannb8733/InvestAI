import React from 'react'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { percent as asPercent } from '@/shared/lib/numberFormat'

interface ReliabilityScoreProps {
  reliabilityScore: number | null | undefined
  skillScore: number
  hitRate: number | null | undefined
  hitRateSignificant: boolean
  hitRateN: number
  modelConfidence: string
}

function confidenceLabel(modelConfidence: string) {
  if (modelConfidence === 'useful') return 'Mieux que le hasard (significatif)'
  if (modelConfidence === 'uncertain') return 'Pas significativement mieux que le hasard'
  return 'Moins bien que le hasard'
}

export const ReliabilityScore = React.memo(({
  reliabilityScore, skillScore, hitRate, hitRateSignificant, hitRateN, modelConfidence,
}: ReliabilityScoreProps) => {
  if (reliabilityScore == null || hitRate == null) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="text-xs text-muted-foreground cursor-help">Pas encore mesurée</span>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="text-xs">
              {hitRateN} prévision{hitRateN > 1 ? 's' : ''} passée{hitRateN > 1 ? 's' : ''} vérifiée{hitRateN > 1 ? 's' : ''} à cet horizon :
              il en faut au moins 10 pour mesurer une fiabilité.
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    )
  }

  const score = Math.round(reliabilityScore)
  const color = score >= 60 ? 'bg-gain' : score >= 50 ? 'bg-warning' : 'bg-loss'
  const textColor = score >= 60 ? 'text-gain' : score >= 50 ? 'text-warning' : 'text-loss'

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="flex items-center gap-2 cursor-help">
            <div className="w-14 h-2 rounded-full bg-muted overflow-hidden">
              <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(score, 100)}%` }} />
            </div>
            <span className={`text-xs font-bold ${textColor}`}>{score}</span>
          </div>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">
          <p className="text-xs font-medium mb-1">{confidenceLabel(modelConfidence)}</p>
          <p className="text-xs">
            Direction juste : {asPercent(hitRate, 0)} sur {hitRateN} prévisions passées vérifiées
            {hitRateSignificant ? ' (significatif)' : ' (non significatif)'}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Mesuré contre le cours réel à la date cible. Skill du backtest interne : {asPercent(skillScore, 0)}.
          </p>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
})
ReliabilityScore.displayName = 'ReliabilityScore'

export const VariationBar = React.memo(({ percent }: { percent: number }) => {
  const clamped = Math.max(-20, Math.min(20, percent))
  const width = Math.abs(clamped) / 20 * 50
  const isPositive = percent >= 0

  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-2 rounded-full bg-muted relative overflow-hidden">
        <div
          className={`absolute h-full rounded-full ${isPositive ? 'bg-gain' : 'bg-loss'}`}
          style={{
            width: `${width}%`,
            left: isPositive ? '50%' : `${50 - width}%`,
          }}
        />
        <div className="absolute left-1/2 top-0 w-px h-full bg-muted-foreground/30" />
      </div>
      <span className={`text-sm font-bold tabular-nums ${isPositive ? 'text-gain' : 'text-loss'}`}>
        {asPercent(percent, 1, true)}
      </span>
    </div>
  )
})
VariationBar.displayName = 'VariationBar'
