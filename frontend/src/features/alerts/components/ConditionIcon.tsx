import { AlertTriangle, CheckCircle, TrendingDown, TrendingUp } from 'lucide-react'

export default function ConditionIcon({ condition }: { condition: string }) {
  if (condition === 'target_break_even') return <CheckCircle className="h-4 w-4 text-gain" />
  if (condition === 'volatility_spike') return <AlertTriangle className="h-4 w-4 text-warning" />
  if (condition.includes('up') || condition.includes('above')) return <TrendingUp className="h-4 w-4 text-gain" />
  return <TrendingDown className="h-4 w-4 text-loss" />
}
