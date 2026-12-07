import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ProjectionResult } from '../types'

interface Props {
  result: ProjectionResult
  formatCurrency: (v: number) => string
}

export default function ProjectionResults({ result, formatCurrency }: Props) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Résultats de la projection</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 rounded-lg bg-accent/10">
            <p className="text-sm text-muted-foreground">Valeur finale</p>
            <p className="text-2xl font-serif font-medium">{formatCurrency(result.final_value)}</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-gain/10">
            <p className="text-sm text-muted-foreground">Valeur réelle (inflation)</p>
            <p className="text-2xl font-serif font-medium">{formatCurrency(result.real_final_value)}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="text-center p-4 rounded-lg bg-accent/10">
            <p className="text-sm text-muted-foreground">Contributions totales</p>
            <p className="text-xl font-bold">{formatCurrency(result.total_contributions)}</p>
          </div>
          <div className="text-center p-4 rounded-lg bg-warning/10">
            <p className="text-sm text-muted-foreground">Gains totaux</p>
            <p className="text-xl font-bold text-gain">+{formatCurrency(result.total_returns)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
