import { useMemo, type Dispatch, type SetStateAction } from 'react'
import { Calculator, Flame, Loader2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { FIREProbResult, FireParams, Runner } from '../types'
import InflationField from './InflationField'
import SaveScenarioButton from './SaveScenarioButton'

interface Props {
  params: FireParams
  setParams: Dispatch<SetStateAction<FireParams>>
  result: FIREProbResult | null
  mutation: Runner<FireParams>
  livePortfolioValue: number
  formatCurrency: (v: number) => string
  userCurrency: string
  onSave: () => void
}

const nullableNumber = (raw: string) => (raw === '' ? null : parseFloat(raw) || 0)

export default function FireForm({
  params,
  setParams,
  result,
  mutation,
  livePortfolioValue,
  formatCurrency,
  userCurrency,
  onSave,
}: Props) {
  const profileDefaults = useMemo(() => {
    const from = result?.assumptions.defaults_from
    if (!from) return []
    return Object.entries(from)
      .filter(([, source]) => source.includes('profil investisseur'))
      .map(([field]) => field)
  }, [result])
  const liveValue = Math.round(livePortfolioValue * 100) / 100

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Flame className="h-5 w-5 text-warning" />
          Calculateur FIRE probabiliste
          {profileDefaults.length > 0 && <Badge variant="accent">Pré-rempli depuis ton profil investisseur</Badge>}
        </CardTitle>
        <CardDescription>
          FIRE (indépendance financière, retraite anticipée) : au lieu d’un chiffre unique, une
          simulation Monte Carlo estime tes chances d’atteindre l’indépendance financière année par année.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fire-current-value">Valeur actuelle du portefeuille</Label>
            <div className="relative">
              <Input
                id="fire-current-value"
                type="number"
                value={params.current_portfolio_value}
                onChange={(e) => setParams({ ...params, current_portfolio_value: parseFloat(e.target.value) || 0 })}
              />
              {livePortfolioValue > 0 && params.current_portfolio_value !== liveValue && (
                <button
                  type="button"
                  onClick={() => setParams({ ...params, current_portfolio_value: liveValue })}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-accent hover:text-accent"
                >
                  Réinitialiser
                </button>
              )}
            </div>
            {livePortfolioValue > 0 && (
              <p className="text-xs text-muted-foreground">Valeur live : {formatCurrency(livePortfolioValue)}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="fire-monthly-contribution">Épargne mensuelle</Label>
            <Input
              id="fire-monthly-contribution"
              type="number"
              min={0}
              placeholder="auto : profil investisseur"
              value={params.monthly_contribution ?? ''}
              onChange={(e) => setParams({ ...params, monthly_contribution: nullableNumber(e.target.value) })}
            />
            <p className="text-xs text-muted-foreground">Vide = DCA mensuel de ton profil investisseur</p>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="fire-monthly-expenses">Dépenses mensuelles prévues à la retraite</Label>
          <Input
            id="fire-monthly-expenses"
            type="number"
            value={params.monthly_expenses}
            onChange={(e) => setParams({ ...params, monthly_expenses: parseFloat(e.target.value) || 0 })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fire-expected-return">Rendement annuel attendu (%)</Label>
            <Input
              id="fire-expected-return"
              type="number"
              step="0.1"
              min={-5}
              max={20}
              placeholder="auto : profil investisseur"
              value={params.expected_annual_return ?? ''}
              onChange={(e) => setParams({ ...params, expected_annual_return: nullableNumber(e.target.value) })}
            />
            <p className="text-xs text-muted-foreground">Vide = selon ton profil de risque</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="fire-volatility">Volatilité annuelle (%)</Label>
            <Input
              id="fire-volatility"
              type="number"
              step="0.5"
              min={1}
              max={80}
              placeholder="auto : profil investisseur"
              value={params.annual_volatility ?? ''}
              onChange={(e) => setParams({ ...params, annual_volatility: nullableNumber(e.target.value) })}
            />
            <p className="text-xs text-muted-foreground">Écart-type des rendements annuels</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <InflationField
            id="fire-inflation"
            value={params.inflation_rate}
            onChange={(rate) => setParams({ ...params, inflation_rate: rate })}
            userCurrency={userCurrency}
          />
          <div className="space-y-2">
            <Label htmlFor="fire-withdrawal-rate">Taux de retrait (%)</Label>
            <Input
              id="fire-withdrawal-rate"
              type="number"
              step="0.1"
              min={2}
              max={8}
              value={params.withdrawal_rate}
              onChange={(e) => setParams({ ...params, withdrawal_rate: parseFloat(e.target.value) || 0 })}
            />
            <p className="text-xs text-muted-foreground">Entre 2 % et 8 % (règle des 4 %)</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="fire-years-horizon">Horizon (années)</Label>
            <Input
              id="fire-years-horizon"
              type="number"
              min={1}
              max={50}
              value={params.years_horizon}
              onChange={(e) => setParams({ ...params, years_horizon: parseInt(e.target.value) || 0 })}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fire-index-contributions" className="block">
              Indexation de l'épargne
            </Label>
            <label
              htmlFor="fire-index-contributions"
              className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-input px-3 text-sm"
            >
              <Checkbox
                id="fire-index-contributions"
                checked={params.index_contributions}
                onCheckedChange={(checked) => setParams({ ...params, index_contributions: checked === true })}
              />
              Indexer mon épargne sur l'inflation
            </label>
            <p className="text-xs text-muted-foreground">L'objectif FIRE, lui, est toujours indexé</p>
          </div>
        </div>

        <Button
          className="w-full"
          onClick={() => mutation.mutate(params)}
          disabled={mutation.isPending || params.monthly_expenses <= 0}
        >
          {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Calculator className="mr-2 h-4 w-4" />}
          Simuler (1 000 trajectoires)
        </Button>

        <SaveScenarioButton onSave={onSave} disabled={!result} />
      </CardContent>
    </Card>
  )
}
