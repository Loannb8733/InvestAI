import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatSignedPercent } from '@/features/portfolio/format'
import { formatPercent } from '@/lib/utils'
import type { DCAResult } from '../types'

interface Props {
  result: DCAResult
  formatCurrency: (v: number) => string
}

export default function DcaResults({ result, formatCurrency }: Props) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Résultats DCA</CardTitle>
        <CardDescription>
          Simulation sur {result.n_paths} trajectoires — médianes et fourchettes p10-p90.
          Aucun chiffre n'est garanti.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 rounded-lg bg-accent/10">
            <p className="text-sm text-muted-foreground">Total investi</p>
            <p className="text-2xl font-serif font-medium">{formatCurrency(result.total_invested)}</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-gain/10">
            <p className="text-sm text-muted-foreground">Médiane DCA (valeur finale)</p>
            <p className="text-2xl font-serif font-medium">{formatCurrency(result.dca_p50)}</p>
            <p className="text-xs text-muted-foreground">
              p10-p90 : {formatCurrency(result.dca_p10)} – {formatCurrency(result.dca_p90)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 rounded-lg bg-accent/10">
            <p className="text-sm text-muted-foreground">Investissement en une fois (médiane)</p>
            <p className="text-xl font-bold">{formatCurrency(result.lumpsum_p50)}</p>
            <p className="text-xs text-muted-foreground">
              p10-p90 : {formatCurrency(result.lumpsum_p10)} – {formatCurrency(result.lumpsum_p90)}
            </p>
          </div>
          <div className="text-center p-4 rounded-lg bg-warning/10">
            <p className="text-sm text-muted-foreground">Rendement DCA (médiane)</p>
            <p className={`text-xl font-bold ${result.return_percent >= 0 ? 'text-gain' : 'text-loss'}`}>
              {formatSignedPercent(result.return_percent, 2)}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-muted space-y-2">
          <p className="text-sm font-medium">Progressif (DCA) ou en une fois : lequel fait mieux ?</p>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">
              {`Dans ${formatPercent(result.prob_dca_beats_ls, 0)} des scénarios simulés`}
            </span>
            <span className="font-medium">le DCA fait mieux que l’investissement en une fois</span>
          </div>
          <div className="h-2 bg-background rounded-full overflow-hidden">
            <div
              className="h-full bg-accent transition-all"
              style={{ width: `${Math.min(Math.max(result.prob_dca_beats_ls, 0), 100)}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Les deux stratégies sont évaluées sur les mêmes {result.n_paths} trajectoires de
            rendements — la comparaison est donc à risque identique.
          </p>
        </div>
      </CardContent>
    </Card>
  )
}
