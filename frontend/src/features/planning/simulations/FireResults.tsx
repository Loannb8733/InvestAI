import { CheckCircle, Clock, DollarSign, Flame, Percent, Target } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPercent } from '@/lib/utils'
import type { FIREProbResult } from '../types'

interface Props {
  result: FIREProbResult
  formatCurrency: (v: number) => string
}

export default function FireResults({ result, formatCurrency }: Props) {
  const progress = Math.min((result.assumptions.current_value / result.fire_number_today) * 100, 100)

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Résultats FIRE</CardTitle>
        <CardDescription>
          Simulation sur {result.n_paths.toLocaleString('fr-FR')} trajectoires — le passé
          ne préjuge pas des performances futures.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="text-center p-5 rounded-lg bg-warning/10">
          <Flame className="h-8 w-8 mx-auto text-warning mb-2" />
          <p className="text-3xl font-serif font-medium">
            {(result.prob_at_horizon * 100).toFixed(0)} % de chances d'être FIRE
          </p>
          <p className="text-sm text-muted-foreground">
            d'ici {result.prob_by_year[result.prob_by_year.length - 1]?.year}
          </p>
        </div>

        <div className="text-center p-4 rounded-lg bg-accent/10">
          <Clock className="h-6 w-6 mx-auto text-accent mb-1" />
          <p className="text-sm text-muted-foreground">Année FIRE médiane</p>
          <p className="text-2xl font-serif font-medium">{result.fire_year_p50 ?? 'au-delà de l’horizon'}</p>
          <p className="text-xs text-muted-foreground">
            optimiste {result.fire_year_p10 ?? '—'} · prudent{' '}
            {result.fire_year_p90 ?? 'au-delà de l’horizon'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 rounded-lg bg-accent/10">
            <Target className="h-6 w-6 mx-auto text-accent mb-1" />
            <p className="text-sm text-muted-foreground">Nombre FIRE (aujourd'hui)</p>
            <p className="text-xl font-serif font-medium">{formatCurrency(result.fire_number_today)}</p>
            <p className="text-xs text-muted-foreground">indexé sur l'inflation ensuite</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-gain/10">
            <DollarSign className="h-6 w-6 mx-auto text-gain mb-1" />
            <p className="text-sm text-muted-foreground">Valeur finale médiane</p>
            <p className="text-xl font-serif font-medium">{formatCurrency(result.final_value_p50)}</p>
            <p className="text-xs text-muted-foreground">
              p10-p90 : {formatCurrency(result.final_value_p10)} –{' '}
              {formatCurrency(result.final_value_p90)}
            </p>
          </div>
        </div>

        <div className={`p-4 rounded-lg ${result.survival_prob_30y < 0.8 ? 'bg-loss/10' : 'bg-gain/10'}`}>
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium flex items-center gap-1.5">
              <Percent className="h-4 w-4" />
              Survie post-FIRE : {formatPercent(result.survival_prob_30y * 100, 1)} sur 30 ans de retraits
            </p>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Simulation séparée, sur le modèle de l’étude Trinity : départ au nombre FIRE, retraits de tes
            dépenses indexées sur l'inflation pendant 30 ans, sans aucune épargne. C'est le
            pourcentage de trajectoires où le capital n'est jamais épuisé.
          </p>
        </div>

        {result.prob_by_year[0]?.prob === 1 && (
          <div className="flex items-center gap-2 p-4 rounded-lg bg-gain/20 text-gain">
            <CheckCircle className="h-5 w-5" />
            <span className="font-medium">Félicitations ! Ton portefeuille atteint déjà le nombre FIRE.</span>
          </div>
        )}

        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Progression vers le nombre FIRE</span>
            <span>{formatPercent(progress, 1)}</span>
          </div>
          <div className="h-3 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-gain transition-all" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
