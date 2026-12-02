import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { formatCurrency } from '@/lib/utils'
import { AlertTriangle, ArrowDown, ArrowUp, Target } from 'lucide-react'
import { REGIME_LABEL } from '../regimes'
import { decimal, percent } from '@/shared/lib/numberFormat'
import type { TopBottomEstimates } from '../types'

type Estimate = TopBottomEstimates['per_asset'][number]
type TurningPoint = Estimate['next_top']

const MONTHS = ['', 'jan', 'fév', 'mar', 'avr', 'mai', 'juin', 'juil', 'août', 'sep', 'oct', 'nov', 'déc']
const REGIME_OUTLINE: Record<string, string> = {
  bearish: 'text-loss border-loss/30',
  bullish: 'text-gain border-gain/30',
  top: 'text-warning border-warning/30',
  bottom: 'text-accent border-accent/30',
}

function shortDate(value: string) {
  const [, m, day] = value.split('-')
  return `${parseInt(day)} ${MONTHS[parseInt(m)]}`
}

const TONES = {
  accent: { text: 'text-accent', bg: 'bg-accent' },
  warning: { text: 'text-warning', bg: 'bg-warning' },
  gain: { text: 'text-gain', bg: 'bg-gain' },
  loss: { text: 'text-loss', bg: 'bg-loss' },
}

function confidenceTone(confidence: number) {
  if (confidence >= 0.6) return TONES.gain
  if (confidence >= 0.3) return TONES.warning
  return TONES.loss
}

function TargetCell({ point, tone, sign }: { point: TurningPoint; tone: 'accent' | 'warning'; sign: '-' | '+' }) {
  const { text, bg } = TONES[tone]
  return (
    <td className="py-3 px-3">
      <div className="flex flex-col items-center gap-0.5">
        <span className={`text-sm font-bold ${text} tabular-nums`}>{formatCurrency(point.estimated_price)}</span>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground">{shortDate(point.estimated_date)} (~{point.estimated_days} j)</span>
          <span className={`text-[10px] font-medium ${text}`}>{percent(sign === '-' ? -point.distance_pct : point.distance_pct, 1, true)}</span>
        </div>
        <div className="w-20 h-1 rounded-full bg-muted overflow-hidden mt-0.5">
          <div className={`h-full rounded-full ${bg}`} style={{ width: `${Math.min(100, point.distance_pct * 3)}%` }} />
        </div>
      </div>
    </td>
  )
}

function ConfidenceCell({ estimate }: { estimate: Estimate }) {
  const confidence = estimate.next_bottom.confidence
  const tone = confidenceTone(confidence)
  return (
    <td className="py-3 px-3 text-center">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex flex-col items-center gap-1 cursor-help">
              <div className="w-10 h-1.5 rounded-full bg-muted overflow-hidden">
                <div className={`h-full rounded-full ${tone.bg}`} style={{ width: `${(confidence * 100).toFixed(0)}%` }} />
              </div>
              <span className={`text-[10px] font-medium ${tone.text}`}>
                {percent(confidence * 100, 0)}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="text-xs">
              Confiance basée sur : clarté du régime, significativité du theta OU ({decimal(estimate.ou_parameters.theta, 3)}), et quantité de données historiques
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </td>
  )
}

function EstimateRow({ estimate }: { estimate: Estimate }) {
  const isBtc = estimate.symbol === 'BTC'
  return (
    <tr className={`border-b last:border-0 ${isBtc ? 'bg-primary/5' : ''}`}>
      <td className="py-3 px-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{estimate.symbol}</span>
          {isBtc && <Badge variant="outline" className="text-[10px] px-1.5 py-0">Réf.</Badge>}
          <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${REGIME_OUTLINE[estimate.current_regime] ?? 'text-gray-500'}`}>
            {REGIME_LABEL[estimate.current_regime] || estimate.current_regime}
          </Badge>
        </div>
      </td>
      <td className="py-3 px-3 text-center">
        <span className="text-sm font-medium tabular-nums">{formatCurrency(estimate.current_price)}</span>
      </td>
      <TargetCell point={estimate.next_bottom} tone="accent" sign="-" />
      <TargetCell point={estimate.next_top} tone="warning" sign="+" />
      <ConfidenceCell estimate={estimate} />
    </tr>
  )
}

export default function TopBottomCard({ estimates }: { estimates: TopBottomEstimates }) {
  const { btc, per_asset } = estimates
  const all = btc ? [btc, ...per_asset.filter((a) => a.symbol !== 'BTC')] : per_asset
  if (all.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm flex items-center gap-2">
          <Target className="h-4 w-4 text-primary" />
          Estimations Top / Bottom
        </CardTitle>
        <CardDescription>
          Prix cibles et dates estimés via mean-reversion (Ornstein-Uhlenbeck) + niveaux support/résistance
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b">
                <th scope="col" className="text-left py-2 px-3 text-xs font-medium">Actif</th>
                <th scope="col" className="text-center py-2 px-3 text-xs font-medium">Prix actuel</th>
                <th scope="col" className="text-center py-2 px-3 text-xs font-medium">
                  <span className="flex items-center justify-center gap-1">
                    <ArrowDown className="h-3 w-3 text-accent" />
                    Bottom estimé
                  </span>
                </th>
                <th scope="col" className="text-center py-2 px-3 text-xs font-medium">
                  <span className="flex items-center justify-center gap-1">
                    <ArrowUp className="h-3 w-3 text-warning" />
                    Top estimé
                  </span>
                </th>
                <th scope="col" className="text-center py-2 px-3 text-xs font-medium">Confiance</th>
              </tr>
            </thead>
            <tbody>
              {all.map((estimate) => <EstimateRow key={estimate.symbol} estimate={estimate} />)}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex items-start gap-2 p-2 rounded bg-muted/30">
          <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground mt-0.5 shrink-0" />
          <p className="text-[10px] text-muted-foreground leading-relaxed">
            Ces estimations sont basées sur un modèle de mean-reversion (Ornstein-Uhlenbeck) et des niveaux support/résistance historiques.
            Elles représentent des cibles statistiques, pas des prédictions certaines. En conditions extrêmes (crash, euphorie),
            les prix réels peuvent largement dépasser ces bornes.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
