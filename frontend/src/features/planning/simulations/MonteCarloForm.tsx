import { BarChart3, Info, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { currencySymbol } from '@/lib/utils'
import type { MonteCarloParams, Runner } from '../types'
import SaveScenarioButton from './SaveScenarioButton'

interface Props {
  params: MonteCarloParams
  setParams: (p: MonteCarloParams) => void
  mutation: Runner<MonteCarloParams>
  userCurrency: string
  canSave: boolean
  onSave: () => void
}

export default function MonteCarloForm({ params, setParams, mutation, userCurrency, canSave, onSave }: Props) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-accent" />
          Simulation Monte Carlo
        </CardTitle>
        <CardDescription>
          5 000 simulations aléatoires fondées sur la volatilité passée de ton portefeuille.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="mc-horizon">Horizon (jours)</Label>
          <Select value={String(params.horizon)} onValueChange={(v) => setParams({ ...params, horizon: parseInt(v) })}>
            <SelectTrigger id="mc-horizon">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="30">30 jours</SelectItem>
              <SelectItem value="90">90 jours (3 mois)</SelectItem>
              <SelectItem value="180">180 jours (6 mois)</SelectItem>
              <SelectItem value="365">365 jours (1 an)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="mc-withdrawal-rate">Taux de retrait annuel (%)</Label>
            <Input
              id="mc-withdrawal-rate"
              type="number"
              step="0.5"
              value={params.annual_withdrawal_rate}
              onChange={(e) => setParams({ ...params, annual_withdrawal_rate: parseFloat(e.target.value) || 0 })}
            />
            <p className="text-xs text-muted-foreground">0 = aucun retrait, tu conserves tout</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="mc-ter">TER / Frais annuels (%)</Label>
            <Input
              id="mc-ter"
              type="number"
              step="0.05"
              value={params.ter_percentage}
              onChange={(e) => setParams({ ...params, ter_percentage: parseFloat(e.target.value) || 0 })}
            />
            <p className="text-xs text-muted-foreground">Déduit à chaque itération</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="mc-monthly-withdrawal">{`Retrait mensuel (${currencySymbol(userCurrency)}/mois)`}</Label>
          <Input
            id="mc-monthly-withdrawal"
            type="number"
            step="50"
            min="0"
            value={params.monthly_withdrawal}
            onChange={(e) => setParams({ ...params, monthly_withdrawal: parseFloat(e.target.value) || 0 })}
          />
          <p className="text-xs text-muted-foreground">
            Montant fixe retiré chaque mois. 0 = aucun retrait fixe. S'il est renseigné, il
            remplace le taux de retrait annuel.
          </p>
        </div>

        <div className="flex items-start gap-2 p-3 rounded-lg bg-accent/5 text-sm text-muted-foreground">
          <Info className="h-4 w-4 mt-0.5 shrink-0 text-accent" />
          <span>
            Les rendements de tes actifs varient ensemble, selon leurs corrélations passées, et la
            volatilité est atténuée pour les horizons longs. Les retraits et les frais sont appliqués
            chaque jour, au prorata.
          </span>
        </div>

        <Button className="w-full" onClick={() => mutation.mutate(params)} disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <BarChart3 className="mr-2 h-4 w-4" />}
          Simuler (5 000 chemins)
        </Button>

        <SaveScenarioButton onSave={onSave} disabled={!canSave} />
      </CardContent>
    </Card>
  )
}
