import { LineChart, Loader2, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ProjectionParams, Runner } from '../types'
import InflationField from './InflationField'
import SaveScenarioButton from './SaveScenarioButton'

interface ProjectionFormProps {
  params: ProjectionParams
  setParams: (p: ProjectionParams) => void
  mutation: Runner<ProjectionParams>
  userCurrency: string
  canSave: boolean
  onSave: () => void
}

export default function ProjectionForm({ params, setParams, mutation, userCurrency, canSave, onSave }: ProjectionFormProps) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <LineChart className="h-5 w-5 text-accent" />
          Projection de portefeuille
        </CardTitle>
        <CardDescription>Projetez la croissance de votre portefeuille dans le temps.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="projection-years">Horizon (années)</Label>
            <Input
              id="projection-years"
              type="number"
              value={params.years}
              onChange={(e) => setParams({ ...params, years: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="projection-expected-return">Rendement annuel (%)</Label>
            <Input
              id="projection-expected-return"
              type="number"
              step="0.1"
              value={params.expected_return}
              onChange={(e) => setParams({ ...params, expected_return: parseFloat(e.target.value) || 0 })}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="projection-expense-ratio">Frais annuels / TER (%)</Label>
            <Input
              id="projection-expense-ratio"
              type="number"
              step="0.05"
              value={params.expense_ratio}
              onChange={(e) => setParams({ ...params, expense_ratio: parseFloat(e.target.value) || 0 })}
            />
            <p className="text-xs text-muted-foreground">Déduit du rendement brut</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="projection-monthly-contribution">Contribution mensuelle</Label>
            <Input
              id="projection-monthly-contribution"
              type="number"
              value={params.monthly_contribution}
              onChange={(e) => setParams({ ...params, monthly_contribution: parseFloat(e.target.value) || 0 })}
            />
          </div>
        </div>

        <InflationField
          id="projection-inflation"
          value={params.inflation_rate}
          onChange={(rate) => setParams({ ...params, inflation_rate: rate })}
          userCurrency={userCurrency}
        />

        <Button className="w-full" onClick={() => mutation.mutate(params)} disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <TrendingUp className="mr-2 h-4 w-4" />}
          Projeter
        </Button>

        <SaveScenarioButton onSave={onSave} disabled={!canSave} />
      </CardContent>
    </Card>
  )
}
