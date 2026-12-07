import type { BadgeProps } from '@/components/ui/badge'
import type { SavedScenario, ScenarioKind } from './types'

export const SCENARIO_KIND_META: Record<ScenarioKind, { label: string; badge: BadgeProps['variant'] }> = {
  fire: { label: 'FIRE', badge: 'warning' },
  projection: { label: 'Projection', badge: 'accent' },
  montecarlo: { label: 'Monte Carlo', badge: 'secondary' },
  dca: { label: 'DCA', badge: 'gain' },
}

const FREQUENCY_LABELS: Record<string, string> = {
  weekly: 'Hebdomadaire',
  monthly: 'Mensuel',
  quarterly: 'Trimestriel',
}

type FieldFormat = 'currency' | 'percent' | 'number' | 'years' | 'months' | 'days' | 'bool' | 'frequency' | 'raw'

interface ScenarioField {
  key: string
  label: string
  format: FieldFormat
}

export const SCENARIO_FIELDS: Record<ScenarioKind, { params: ScenarioField[]; results: ScenarioField[] }> = {
  fire: {
    params: [
      { key: 'current_value', label: 'Valeur de départ', format: 'currency' },
      { key: 'monthly_contribution', label: 'Épargne mensuelle', format: 'currency' },
      { key: 'annual_expenses', label: 'Dépenses annuelles (retraite)', format: 'currency' },
      { key: 'expected_annual_return', label: 'Rendement annuel', format: 'percent' },
      { key: 'annual_volatility', label: 'Volatilité annuelle', format: 'percent' },
      { key: 'inflation_rate', label: 'Inflation', format: 'percent' },
      { key: 'withdrawal_rate', label: 'Taux de retrait', format: 'percent' },
      { key: 'index_contributions', label: 'Épargne indexée sur l’inflation', format: 'bool' },
      { key: 'years_horizon', label: 'Horizon', format: 'years' },
      { key: 'n_paths', label: 'Trajectoires simulées', format: 'number' },
      { key: 'current_portfolio_value', label: 'Valeur du portefeuille (ancien)', format: 'currency' },
      { key: 'monthly_expenses', label: 'Dépenses mensuelles (ancien)', format: 'currency' },
    ],
    results: [
      { key: 'prob_at_horizon', label: 'Prob. FIRE à l’horizon', format: 'percent' },
      { key: 'fire_year_p50', label: 'Année FIRE médiane', format: 'raw' },
      { key: 'fire_year_p10', label: 'Année FIRE optimiste (p10)', format: 'raw' },
      { key: 'fire_year_p90', label: 'Année FIRE prudente (p90)', format: 'raw' },
      { key: 'fire_number_today', label: 'Nombre FIRE (aujourd’hui)', format: 'currency' },
      { key: 'survival_prob_30y', label: 'Survie post-FIRE (30 ans)', format: 'percent' },
      { key: 'final_value_p50', label: 'Valeur finale médiane', format: 'currency' },
      { key: 'fire_number', label: 'Nombre FIRE (ancien)', format: 'currency' },
      { key: 'years_to_fire', label: 'Années restantes (ancien)', format: 'years' },
    ],
  },
  projection: {
    params: [
      { key: 'years', label: 'Horizon', format: 'years' },
      { key: 'expected_return', label: 'Rendement annuel', format: 'percent' },
      { key: 'expense_ratio', label: 'Frais annuels / TER', format: 'percent' },
      { key: 'monthly_contribution', label: 'Contribution mensuelle', format: 'currency' },
      { key: 'inflation_rate', label: 'Inflation', format: 'percent' },
    ],
    results: [
      { key: 'final_value', label: 'Valeur finale', format: 'currency' },
      { key: 'real_final_value', label: 'Valeur réelle (inflation)', format: 'currency' },
      { key: 'total_contributions', label: 'Contributions totales', format: 'currency' },
      { key: 'total_returns', label: 'Gains totaux', format: 'currency' },
    ],
  },
  montecarlo: {
    params: [
      { key: 'horizon', label: 'Horizon', format: 'days' },
      { key: 'annual_withdrawal_rate', label: 'Taux de retrait annuel', format: 'percent' },
      { key: 'ter_percentage', label: 'TER / Frais annuels', format: 'percent' },
      { key: 'monthly_withdrawal', label: 'Retrait mensuel', format: 'currency' },
    ],
    results: [
      { key: 'expected_return', label: 'Rendement attendu', format: 'percent' },
      { key: 'prob_positive', label: 'Prob. gain', format: 'percent' },
      { key: 'prob_loss_10', label: 'Prob. perte >10 %', format: 'percent' },
      { key: 'prob_ruin', label: 'Prob. ruine', format: 'percent' },
      { key: 'p5', label: 'P5 (pessimiste)', format: 'percent' },
      { key: 'p50', label: 'P50 (médian)', format: 'percent' },
      { key: 'p95', label: 'P95 (optimiste)', format: 'percent' },
    ],
  },
  dca: {
    params: [
      { key: 'total_amount', label: 'Montant total', format: 'currency' },
      { key: 'frequency', label: 'Fréquence', format: 'frequency' },
      { key: 'duration_months', label: 'Durée', format: 'months' },
      { key: 'expected_volatility', label: 'Volatilité attendue', format: 'percent' },
      { key: 'expected_return', label: 'Rendement attendu', format: 'percent' },
    ],
    results: [
      { key: 'total_invested', label: 'Total investi', format: 'currency' },
      { key: 'dca_p50', label: 'Médiane DCA', format: 'currency' },
      { key: 'dca_p10', label: 'DCA p10', format: 'currency' },
      { key: 'dca_p90', label: 'DCA p90', format: 'currency' },
      { key: 'lumpsum_p50', label: 'Médiane en une fois', format: 'currency' },
      { key: 'return_percent', label: 'Rendement DCA (médiane)', format: 'percent' },
      { key: 'prob_dca_beats_ls', label: 'Prob. DCA meilleur qu’en une fois', format: 'percent' },
    ],
  },
}

export function scenarioKindOf(sim: SavedScenario): ScenarioKind {
  const k = sim.parameters?.kind
  if (k === 'fire' || k === 'projection' || k === 'montecarlo' || k === 'dca') return k
  if (sim.simulation_type === 'fire' || sim.simulation_type === 'projection' || sim.simulation_type === 'dca') {
    return sim.simulation_type
  }
  return 'projection'
}

export const formatScenarioDate = (iso: string) =>
  new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })

export function formatFieldValue(value: unknown, format: FieldFormat, formatCurrency: (v: number) => string): string {
  if (value === null || value === undefined || value === '') return '—'
  switch (format) {
    case 'currency':
      return formatCurrency(Number(value))
    case 'percent':
      return `${Number(value).toLocaleString('fr-FR', { maximumFractionDigits: 2 })} %`
    case 'years':
      return `${value} an${Number(value) > 1 ? 's' : ''}`
    case 'months':
      return `${value} mois`
    case 'days':
      return `${value} jours`
    case 'bool':
      return value ? 'Oui' : 'Non'
    case 'frequency':
      return FREQUENCY_LABELS[String(value)] ?? String(value)
    case 'raw':
      return String(value)
    default:
      return Number(value).toLocaleString('fr-FR')
  }
}
