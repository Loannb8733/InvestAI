import { counted, formatCurrency, formatPercent } from '@/lib/utils'
import type { Goal, GoalStrategy } from '../types'

const HORIZON_MONTHS = 600

const STRATEGIES: Record<GoalStrategy, { adjective: string; annualReturn: number }> = {
  conservative: { adjective: 'prudente', annualReturn: 0.05 },
  moderate: { adjective: 'modérée', annualReturn: 0.08 },
  aggressive: { adjective: 'agressive', annualReturn: 0.12 },
}

const isStrategy = (value: string): value is GoalStrategy => value in STRATEGIES

export const strategyOf = (value: string) => STRATEGIES[isStrategy(value) ? value : 'moderate']

export const money = (value: number | string, currency: string) =>
  formatCurrency(value, currency, { maximumFractionDigits: 0 })

const monthYear = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' })

function monthsToTarget(current: number, target: number, monthly: number, annualReturn: number): number | null {
  if (current >= target) return 0
  const rate = annualReturn / 12
  let balance = current
  for (let month = 1; month <= HORIZON_MONTHS; month += 1) {
    balance = balance * (1 + rate) + monthly
    if (balance >= target) return month
  }
  return null
}

function duration(months: number): string {
  const years = Math.floor(months / 12)
  const rest = months % 12
  return [years > 0 ? counted(years, 'an', 'ans') : '', rest > 0 ? counted(rest, 'mois', 'mois') : '']
    .filter(Boolean)
    .join(' ')
}

function monthIndex(date: Date) {
  return date.getFullYear() * 12 + date.getMonth()
}

function deadlineOf(deadline: string, now: Date) {
  const [year, month] = deadline.split('-').map(Number)
  const date = new Date(year, month - 1, 1)
  return { label: monthYear.format(date), months: monthIndex(date) - monthIndex(now) }
}

export function parseEffort(raw: string): { value: number | null; invalid: boolean } {
  const value = Number(raw)
  if (raw.trim() === '') return { value: null, invalid: false }
  if (!Number.isFinite(value) || value < 0) return { value: null, invalid: true }
  return { value: value > 0 ? value : null, invalid: false }
}

export function scenarioSentence(goal: Goal, effort: number | null, now: Date = new Date()): string {
  if (effort === null) return 'Indique ton effort mensuel pour voir quand tu atteindras cet objectif.'
  const strategy = strategyOf(goal.strategy_type)
  const target = Number(goal.target_amount)
  const months = monthsToTarget(Number(goal.current_amount), target, effort, strategy.annualReturn)
  const pace = `${money(effort, goal.currency)}/mois`
  if (months === 0) return 'Montant cible déjà atteint.'
  if (months === null) return `Avec ${pace}, cet objectif resterait hors de portée d’ici 50 ans.`
  const reached = monthYear.format(new Date(now.getFullYear(), now.getMonth() + months, 1))
  const deadline = goal.deadline_date ? deadlineOf(goal.deadline_date, now) : null
  const timing = deadline ? `, ${months <= deadline.months ? 'avant' : 'après'} ta date limite de ${deadline.label}` : ''
  return (
    `Avec ${pace} et une stratégie ${strategy.adjective} (environ ${formatPercent(strategy.annualReturn * 100, 0)} par an), ` +
    `tu atteindrais ${money(target, goal.currency)} dans ${duration(months)} (${reached})${timing}.`
  )
}
