import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Zap } from 'lucide-react'
import { counted } from '@/lib/utils'
import { percent } from '@/shared/lib/numberFormat'
import type { MonteCarloData } from '../types'

interface MonteCarloCardProps {
  monteCarlo: MonteCarloData
}

export default function MonteCarloCard({ monteCarlo }: MonteCarloCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-accent" />
          Simulation Monte Carlo
        </CardTitle>
        <CardDescription>
          {counted(monteCarlo.simulations, 'simulation', 'simulations')} sur {monteCarlo.horizon_days} jours
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">

          <div className="space-y-2">
            {[
              { label: 'Pessimiste (5%)', value: monteCarlo.percentiles.p5, color: 'bg-loss' },
              { label: 'Bas (25%)', value: monteCarlo.percentiles.p25, color: 'bg-warning' },
              { label: 'Médian (50%)', value: monteCarlo.percentiles.p50, color: 'bg-accent' },
              { label: 'Haut (75%)', value: monteCarlo.percentiles.p75, color: 'bg-gain' },
              { label: 'Optimiste (95%)', value: monteCarlo.percentiles.p95, color: 'bg-gain' },
            ].map((p) => (
              <div key={p.label} className="flex items-center gap-3">
                <span className="text-xs w-28 text-muted-foreground">{p.label}</span>
                <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden relative">

                  <div
                    className={`h-full ${p.color} rounded-full absolute`}
                    style={(() => {
                      const scale = 200
                      const centerPct = 50
                      const valClamped = Math.max(-scale, Math.min(scale, p.value))
                      if (valClamped >= 0) {
                        return {
                          left: `${centerPct}%`,
                          width: `${Math.max(1, (valClamped / scale) * centerPct)}%`,
                        }
                      } else {
                        const w = Math.max(1, (Math.abs(valClamped) / scale) * centerPct)
                        return {
                          left: `${centerPct - w}%`,
                          width: `${w}%`,
                        }
                      }
                    })()}
                  />
                  <div className="absolute left-1/2 top-0 bottom-0 w-px bg-foreground/30" />
                </div>
                <span className={`text-xs font-mono w-16 text-right ${p.value >= 0 ? 'text-gain' : 'text-loss'}`}>
                  {percent(p.value, 1, true)}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-4 gap-3 pt-2 border-t">
            <div className="text-center">
              <div className="text-lg font-bold">{percent(monteCarlo.expected_return, 1, true)}</div>
              <div className="text-xs text-muted-foreground">Rendement moyen</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gain">{percent(monteCarlo.prob_positive, 0)}</div>
              <div className="text-xs text-muted-foreground">Prob. gain</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-loss">{percent(monteCarlo.prob_loss_10, 0)}</div>
              <div className="text-xs text-muted-foreground">Prob. perte &gt;10%</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-loss">{percent(monteCarlo.prob_ruin ?? 0, 1)}</div>
              <div className="text-xs text-muted-foreground">Prob. ruine</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
