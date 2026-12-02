import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { ArrowDown, ArrowUp, BarChart3 } from 'lucide-react'
import { percent } from '@/shared/lib/numberFormat'
import type { PredictionSummary } from '../types'

function TrendBar({ summary }: { summary: PredictionSummary }) {
  const total = summary.bullish_assets + summary.neutral_assets + summary.bearish_assets
  if (total === 0) return <div className="flex h-3 rounded-full overflow-hidden bg-muted" />
  const share = (count: number) => ({ width: `${(count / total) * 100}%` })
  return (
    <div className="flex h-3 rounded-full overflow-hidden bg-muted">
      {summary.bullish_assets > 0 && <div className="bg-gain transition-all" style={share(summary.bullish_assets)} />}
      {summary.neutral_assets > 0 && <div className="bg-warning transition-all" style={share(summary.neutral_assets)} />}
      {summary.bearish_assets > 0 && <div className="bg-loss transition-all" style={share(summary.bearish_assets)} />}
    </div>
  )
}

export default function PortfolioForecastCard({ summary, daysAhead }: { summary: PredictionSummary | undefined; daysAhead: number }) {
  return (
    <Card elevation="raised">
      <CardContent className="pt-6">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="h-5 w-5 text-primary" />
          <span className="font-semibold">Prévision portefeuille</span>
          <span className="text-xs text-muted-foreground ml-auto">{summary?.days_ahead ?? daysAhead}j</span>
        </div>
        {summary ? (
          <div className="space-y-4">
            <div className="text-center">
              <div className={`text-4xl font-serif font-medium flex items-center justify-center gap-2 ${summary.expected_change_percent >= 0 ? 'text-gain' : 'text-loss'}`}>
                {summary.expected_change_percent >= 0 ? <ArrowUp className="h-7 w-7" /> : <ArrowDown className="h-7 w-7" />}
                {percent(Math.abs(summary.expected_change_percent), 2)}
              </div>
              <p className="text-sm text-muted-foreground mt-1">
                {formatCurrency(summary.total_current_value)} → {formatCurrency(summary.total_predicted_value)}
              </p>
            </div>
            <div className="space-y-2">
              <TrendBar summary={summary} />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-gain" />{summary.bullish_assets} haussier</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-warning" />{summary.neutral_assets} neutre</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-loss" />{summary.bearish_assets} baissier</span>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-8">Aucune donnée</p>
        )}
      </CardContent>
    </Card>
  )
}
