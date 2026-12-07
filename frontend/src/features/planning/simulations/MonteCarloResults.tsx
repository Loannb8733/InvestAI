import { Flame } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatSignedPercent } from '@/features/portfolio/format'
import { formatPercent } from '@/lib/utils'
import type { MonteCarloData, MonteCarloParams } from '../types'

interface Props {
  result: MonteCarloData
  applied: MonteCarloParams | null
  formatCurrency: (v: number) => string
}


export default function MonteCarloResults({ result, applied, formatCurrency }: Props) {
  const ruinous = result.prob_ruin > 20
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Résultats Monte Carlo</CardTitle>
        <CardDescription>
          {`${result.simulations.toLocaleString('fr-FR')} simulations sur ${result.horizon_days} jours`}
          {applied && applied.monthly_withdrawal > 0 && (
            <> — avec retraits de {formatCurrency(applied.monthly_withdrawal)}/mois</>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 rounded-lg bg-accent/10">
            <p className="text-sm text-muted-foreground">Rendement attendu</p>
            <p className={`text-2xl font-serif font-medium ${result.expected_return >= 0 ? 'text-gain' : 'text-loss'}`}>
              {formatSignedPercent(result.expected_return, 2)}
            </p>
          </div>
          <div className="text-center p-4 rounded-lg bg-gain/10">
            <p className="text-sm text-muted-foreground">Prob. gain</p>
            <p className="text-2xl font-serif font-medium">{formatPercent(result.prob_positive, 1)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 rounded-lg bg-loss/10">
            <p className="text-sm text-muted-foreground">Prob. perte &gt; 10 %</p>
            <p className="text-2xl font-serif font-medium text-loss">{formatPercent(result.prob_loss_10, 1)}</p>
          </div>
          <div className={`text-center p-4 rounded-lg ${ruinous ? 'bg-loss/20' : 'bg-warning/10'}`}>
            <p className="text-sm text-muted-foreground">Prob. ruine</p>
            <p className={`text-2xl font-serif font-medium ${ruinous ? 'text-loss' : ''}`}>
              {formatPercent(result.prob_ruin, 1)}
            </p>
          </div>
        </div>

        {ruinous && (
          <div className="flex items-center gap-2 p-3 rounded-lg bg-loss/20 text-loss text-sm">
            <Flame className="h-4 w-4" />
            <span>Probabilité de ruine élevée ! Envisage de réduire le taux de retrait ou de diversifier.</span>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
