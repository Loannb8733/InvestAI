import { Link } from 'react-router'
import { Calculator, Info, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { DcaParams, Runner } from '../types'
import SaveScenarioButton from './SaveScenarioButton'

interface Props {
  params: DcaParams
  setParams: (p: DcaParams) => void
  mutation: Runner<DcaParams>
  canSave: boolean
  onSave: () => void
}

export default function DcaForm({ params, setParams, mutation, canSave, onSave }: Props) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calculator className="h-5 w-5 text-accent" />
          Investissement progressif (DCA)
        </CardTitle>
        <CardDescription>
          Compare un investissement étalé dans le temps à un investissement en une fois,
          sur 500 trajectoires de marché simulées (résultats en médiane et fourchette p10-p90).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="dca-total-amount">Montant total à investir</Label>
          <Input
            id="dca-total-amount"
            type="number"
            value={params.total_amount}
            onChange={(e) => setParams({ ...params, total_amount: parseFloat(e.target.value) || 0 })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="dca-frequency">Fréquence</Label>
            <Select value={params.frequency} onValueChange={(v) => setParams({ ...params, frequency: v })}>
              <SelectTrigger id="dca-frequency">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="weekly">Hebdomadaire</SelectItem>
                <SelectItem value="monthly">Mensuel</SelectItem>
                <SelectItem value="quarterly">Trimestriel</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="dca-duration">Durée (mois)</Label>
            <Input
              id="dca-duration"
              type="number"
              value={params.duration_months}
              onChange={(e) => setParams({ ...params, duration_months: parseInt(e.target.value) || 0 })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="dca-volatility">Volatilité attendue (%)</Label>
            <Input
              id="dca-volatility"
              type="number"
              step="0.1"
              value={params.expected_volatility}
              onChange={(e) => setParams({ ...params, expected_volatility: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dca-expected-return">Rendement attendu (%)</Label>
            <Input
              id="dca-expected-return"
              type="number"
              step="0.1"
              value={params.expected_return}
              onChange={(e) => setParams({ ...params, expected_return: parseFloat(e.target.value) || 0 })}
            />
          </div>
        </div>

        <Button className="w-full" onClick={() => mutation.mutate(params)} disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Calculator className="mr-2 h-4 w-4" />}
          Simuler (500 trajectoires)
        </Button>

        <SaveScenarioButton onSave={onSave} disabled={!canSave} />

        <div className="flex items-start gap-2 p-3 rounded-lg bg-accent/5 text-xs text-muted-foreground">
          <Info className="h-4 w-4 mt-0.5 shrink-0 text-accent" />
          <span>
            Cette simulation est hypothétique (rendement et volatilité supposés).
            Pour un test sur données historiques réelles :{' '}
            <Link to="/reports?tab=optimisations&section=backtest" className="text-accent underline underline-offset-2">
              Backtest DCA (Rapports &rsaquo; Optimisations)
            </Link>
            .
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
