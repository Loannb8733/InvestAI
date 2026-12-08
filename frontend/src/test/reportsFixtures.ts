import { ok, type Handler } from './fakeServer'
import METRICS from './dashboard/metrics.json'
import DCA from './reports/dcaBacktest.json'
import FEES from './reports/fees.json'
import PASSIVE_INCOME from './reports/passiveIncome.json'
import REBALANCING from './reports/rebalancing.json'
import TAX_LOSS from './reports/taxLoss.json'
import TAX_SUMMARY from './reports/taxSummary.json'

import { NOW } from './dashboardFixtures'

export { NOW }

const SECURITIES_UNAVAILABLE = 'Rapport Valeurs Mobilières non disponible - fonctionnalité en cours de développement'

const NO_TAX = { pfu_total: 0, pfu_ir: 0, pfu_ps: 0, flat_tax_30: 0, ir_12_8: 0, ps_17_2: 0, taxable_plus_value: 0 }
const EMPTY_YEAR = { ...TAX_SUMMARY, ...NO_TAX, nb_cessions: 0, total_cessions: 0, total_plus_values: 0, total_moins_values: 0, net_plus_value: 0, exempt: false }

export const TAX_BY_YEAR: Record<number, typeof TAX_SUMMARY> = {
  2026: TAX_SUMMARY,
  2025: { ...TAX_SUMMARY, ...NO_TAX, year: 2025, nb_cessions: 2, total_cessions: 3200.0, total_plus_values: 150.3, total_moins_values: -970.7, net_plus_value: -820.4 },
  2024: { ...EMPTY_YEAR, year: 2024, nb_cessions: 1, total_cessions: 280.0, total_plus_values: 42.5, net_plus_value: 42.5, exempt: true, pfu_rate: 0.3, pfu_ps_rate: 0.172 },
  2023: { ...EMPTY_YEAR, year: 2023, pfu_rate: 0.3, pfu_ps_rate: 0.172 },
  2022: { ...EMPTY_YEAR, year: 2022, pfu_rate: 0.3, pfu_ps_rate: 0.172 },
  2021: { ...EMPTY_YEAR, year: 2021, pfu_rate: 0.3, pfu_ps_rate: 0.172 },
}

export const EMPTY_FEES = {
  total_fees: 0,
  nb_transactions_with_fees: 0,
  nb_frais_non_convertis: 0,
  avg_monthly_fee: 0,
  by_exchange: {},
  by_asset: {},
  by_type: {},
  by_month: {},
  recent_fees: [],
}

export const EMPTY_INCOME = {
  total_income: 0,
  avg_monthly: 0,
  projected_annual: 0,
  by_type: {},
  by_asset: {},
  by_month: {},
  nb_events: 0,
  nb_sans_cours: 0,
  history: [],
}

export const PARTIAL_GAINS = {
  ...TAX_SUMMARY,
  total_plus_values: 2040.2,
  net_plus_value: 1400.0,
  taxable_plus_value: 1400.0,
  pfu_total: 439.6,
  pfu_ir: 179.2,
  pfu_ps: 260.4,
  flat_tax_30: 439.6,
  ir_12_8: 179.2,
  ps_17_2: 260.4,
}

const SECURITIES = TAX_LOSS.opportunities.filter((op) => op.asset_type !== 'crypto')

export const SECURITIES_ONLY = {
  ...TAX_LOSS,
  opportunities: SECURITIES,
  total_harvestable: -515.68,
  estimated_tax_saving: 154.7,
  nb_candidates: SECURITIES.length,
}

export const SMALL_PORTFOLIO = { ...METRICS, total_value: 3000 }

export const NO_HARVEST ={ ...TAX_LOSS, opportunities: [], total_harvestable: 0, estimated_tax_saving: 0, nb_candidates: 0 }

export const ALIGNED = {
  ...REBALANCING,
  categories: REBALANCING.categories.map((c) => ({ ...c, current_value: (c.target_pct / 100) * 40000, current_pct: c.target_pct, drift_pct: 0, drift_eur: 0 })),
  orders: [],
  total_sell_amount: 0,
  total_buy_amount: 0,
  total_estimated_gain: 0,
  total_estimated_tax: 0,
  hhi_before: 3100.0,
}

const round = (value: number, digits: number) => Math.round(value * 10 ** digits) / 10 ** digits
const file =
  (type: string): Handler =>
  (config) => ({ status: 200, data: config.responseType === 'blob' ? new Blob(['contenu'], { type }) : 'contenu' })
const unavailable: Handler = () => ({ status: 501, data: { detail: SECURITIES_UNAVAILABLE } })
const PDF = 'application/pdf'
const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

function backtestOf(symbol: string, amount: number, startYear: number) {
  const months = DCA.monthly_history.filter((m) => m.month >= `${startYear}-01`)
  let units = 0
  const history = months.map((m, i) => {
    units += amount / m.price
    return { month: m.month, price: m.price, units: round(amount / m.price, 8), invested: round((i + 1) * amount, 2), value: round(units * m.price, 2) }
  })
  const invested = months.length * amount
  const value = units * DCA.current_price
  return {
    ...DCA,
    symbol,
    monthly_amount: amount,
    start_date: history[0].month,
    nb_months: history.length,
    total_invested: round(invested, 2),
    total_units: round(units, 8),
    avg_buy_price: round(invested / units, 4),
    current_value: round(value, 2),
    gain_loss: round(value - invested, 2),
    gain_loss_pct: round(((value - invested) / invested) * 100, 2),
    monthly_history: history,
  }
}

const backtest: Handler = (config) => {
  const params = config.params as { symbol: string; monthly_amount: number; start_year: number }
  if (params.monthly_amount < 1) {
    const msg = 'Input should be greater than or equal to 1'
    return { status: 422, data: { detail: [{ type: 'greater_than_equal', loc: ['query', 'monthly_amount'], msg, input: String(params.monthly_amount) }] } }
  }
  if (params.start_year > NOW.getUTCFullYear()) return ok({ error: 'La date de début doit être dans le passé' })(config)
  if (params.symbol === 'XYZ') return ok({ error: "Pas assez d'historique pour XYZ : chargement en cours, réessayez plus tard" })(config)
  return { status: 200, data: backtestOf(params.symbol, params.monthly_amount, params.start_year) }
}

function taxRoutes(): Record<string, Handler> {
  const routes: Record<string, Handler> = {}
  for (const [year, summary] of Object.entries(TAX_BY_YEAR)) {
    routes[`GET /reports/tax/${year}/summary`] = ok(summary)
    routes[`GET /reports/tax/${year}/pdf`] = file(PDF)
    routes[`GET /reports/tax/${year}/excel`] = file(XLSX)
    routes[`GET /reports/tax/securities/${year}/pdf`] = unavailable
    routes[`GET /reports/tax/securities/${year}/excel`] = unavailable
  }
  return routes
}

export function reportsRoutes(): Record<string, Handler> {
  return {
    ...taxRoutes(),
    'GET /reports/available-years': ok({ years: [2026, 2025, 2024] }),
    'GET /reports/performance/pdf': file(PDF),
    'GET /reports/performance/excel': file(XLSX),
    'GET /reports/transactions/pdf': file(PDF),
    'GET /reports/transactions/excel': file(XLSX),
    'GET /reports/transactions/csv': file('text/csv'),
    'GET /reports/rebalancing/targets': ok({ targets: null }),
    'PUT /reports/rebalancing/targets': (config) => ({ status: 200, data: { targets: JSON.parse(String(config.data)).target_allocations } }),
    'GET /reports/rebalancing/drift': ok({ targets: null, categories: [], max_drift_pct: 0.0, total_crypto_value: 0.0 }),
    'POST /reports/rebalancing': ok(REBALANCING),
    'POST /reports/rebalancing/pdf': file(PDF),
    'GET /dashboard': ok(METRICS),
    'GET /insights/fees': ok(FEES),
    'GET /insights/tax-loss-harvesting': ok(TAX_LOSS),
    'GET /insights/passive-income': ok(PASSIVE_INCOME),
    'GET /insights/backtest-dca': backtest,
  }
}
