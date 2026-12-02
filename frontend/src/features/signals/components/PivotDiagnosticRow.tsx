import React from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { ArrowRight, Clock, Flame } from 'lucide-react'
import { decimal, percent } from '@/shared/lib/numberFormat'
import type { MarketCycle } from '../types'

const PHASE_BADGE: Record<string, string> = {
  Euphorie: 'text-loss border-loss/30',
  Distribution: 'text-warning border-warning/30',
  Expansion: 'text-gain border-gain/30',
}

const PRIORITY_BOX: Record<string, string> = { high: 'border-loss/30 bg-loss/5', medium: 'border-warning/30 bg-warning/5' }
const PRIORITY_BADGE: Record<string, string> = { high: 'text-loss border-loss/30', medium: 'text-warning border-warning/30' }
const PRIORITY_LABEL: Record<string, string> = { high: 'Vente prioritaire', medium: 'Surveillance' }

function confidenceColor(confidence: number) {
  if (confidence >= 0.6) return 'oklch(var(--chart-3))'
  if (confidence >= 0.35) return 'oklch(var(--chart-1))'
  return 'oklch(var(--chart-4))'
}

function PivotCard({ pivot }: { pivot: NonNullable<MarketCycle['time_to_pivot']> }) {
  const color = confidenceColor(pivot.confidence)
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary" />
          Time-to-Pivot
        </CardTitle>
        <CardDescription>Estimation du prochain changement de phase</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              {[pivot.current_phase, pivot.next_phase].map((phase, i) => (
                <React.Fragment key={phase}>
                  {i === 1 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                  <Badge variant="outline" className={PHASE_BADGE[phase] ?? 'text-accent border-accent/30'}>
                    {phase}
                  </Badge>
                </React.Fragment>
              ))}
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-3xl font-serif font-medium tabular-nums">~{pivot.estimated_days}</span>
              <span className="text-sm text-muted-foreground">jours</span>
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Phase {pivot.next_phase} prévue dans ~{pivot.estimated_days} jours
            </p>
          </div>
          <div className="text-center">
            <div className="w-12 h-12 rounded-full border-2 flex items-center justify-center" style={{ borderColor: color }}>
              <span className="text-xs font-bold" style={{ color }}>
                {percent(pivot.confidence * 100, 0)}
              </span>
            </div>
            <span className="text-[10px] text-muted-foreground">Confiance</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function DiagnosticCard({ diagnostic }: { diagnostic: MarketCycle['distribution_diagnostic'] }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          <Flame className="h-4 w-4 text-warning" />
          Diagnostic Distribution
        </CardTitle>
        <CardDescription>Actifs en zone de distribution — signaux de vente potentiels</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {diagnostic.map((diag) => (
            <div key={diag.symbol} className={`p-3 rounded-lg border ${PRIORITY_BOX[diag.sell_priority] ?? 'border-muted bg-muted/20'}`}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">{diag.symbol}</span>
                  <Badge variant="outline" className={`text-[10px] px-1.5 py-0 ${PRIORITY_BADGE[diag.sell_priority] ?? 'text-gray-500'}`}>
                    {PRIORITY_LABEL[diag.sell_priority] ?? 'Faible'}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  {diag.rsi !== null && (
                    <span>RSI : <span className={diag.rsi > 70 ? 'text-loss font-medium' : ''}>{decimal(diag.rsi, 1)}</span></span>
                  )}
                  <span>Poids : {percent(diag.weight_pct, 1)}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {diag.signals.map((sig, i) => (
                  <Badge key={i} variant="secondary" className="text-[10px]">{sig}</Badge>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export default function PivotDiagnosticRow({ marketCycle }: { marketCycle: MarketCycle }) {
  const diagnostic = marketCycle.distribution_diagnostic
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {marketCycle.time_to_pivot && <PivotCard pivot={marketCycle.time_to_pivot} />}
      {diagnostic && diagnostic.length > 0 && <DiagnosticCard diagnostic={diagnostic} />}
    </div>
  )
}
