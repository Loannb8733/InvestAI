import { Info } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPercent } from '@/lib/utils'
import type { FIREProbResult } from '../types'

interface Props {
  result: FIREProbResult
  formatCurrency: (v: number) => string
}

const rate = (value: number) => formatPercent(value * 100, 1)

export default function FireAssumptions({ result, formatCurrency }: Props) {
  const a = result.assumptions
  const from = a.defaults_from ?? {}
  const rows: Array<{ key: string; label: string; value: string }> = [
    { key: 'current_value', label: 'Valeur de départ', value: formatCurrency(a.current_value) },
    { key: 'monthly_contribution', label: 'Épargne mensuelle', value: formatCurrency(a.monthly_contribution) },
    { key: 'annual_expenses', label: 'Dépenses annuelles (retraite)', value: formatCurrency(a.annual_expenses) },
    { key: 'withdrawal_rate', label: 'Taux de retrait', value: rate(a.withdrawal_rate) },
    { key: 'annual_return_mean', label: 'Rendement annuel moyen', value: rate(a.annual_return_mean) },
    { key: 'annual_volatility', label: 'Volatilité annuelle', value: rate(a.annual_volatility) },
    { key: 'inflation', label: 'Inflation', value: rate(a.inflation) },
    { key: 'index_contributions', label: 'Épargne indexée sur l’inflation', value: a.index_contributions ? 'Oui' : 'Non' },
    { key: 'years_horizon', label: 'Horizon', value: `${a.years_horizon} ans` },
    { key: 'n_paths', label: 'Trajectoires simulées', value: a.n_paths.toLocaleString('fr-FR') },
  ]

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Info className="h-5 w-5 text-accent" />
          Hypothèses de la simulation
        </CardTitle>
        <CardDescription>
          Toutes les hypothèses réellement appliquées par le moteur — modifie les champs
          ci-dessus pour tester ton propre scénario.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
          {rows.map((row) => (
            <div key={row.key} className="flex items-baseline justify-between gap-4 border-b border-border/50 py-1.5">
              <dt className="text-sm text-muted-foreground">
                {row.label}
                {from[row.key] && <span className="ml-1.5 text-xs text-accent">({from[row.key]})</span>}
              </dt>
              <dd className="font-mono text-sm tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-muted-foreground">
          Rendements mensuels log-normaux indépendants (moyenne et volatilité
          constantes). Simulation sur {result.n_paths.toLocaleString('fr-FR')}{' '}
          trajectoires : ce sont des probabilités sous hypothèses, pas des promesses —
          le passé ne préjuge pas des performances futures.
        </p>
      </CardContent>
    </Card>
  )
}
