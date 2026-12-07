import { useRef, type ReactNode } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { periodLabel as labelOf, type Money } from '../labels'
import type { WidgetId } from '../layout'
import type { BenchmarkSeries, CrowdfundingSummary, DashboardMetrics } from '../types'
import AllocationDriftCard from './AllocationDriftCard'
import AllocationGrid from './AllocationGrid'
import CrowdfundingCard, { CrowdfundingUnavailable } from './CrowdfundingCard'
import CurrencyExposureChart from './CurrencyExposureChart'
import { DraggableWidget } from './CustomizePanel'
import DashboardEarnCard from './DashboardEarnCard'
import DashboardMetricsRow from './DashboardMetricsRow'
import DashboardMunitionsCard from './DashboardMunitionsCard'
import DashboardPnlCard from './DashboardPnlCard'
import DashboardRiskCards from './DashboardRiskCards'
import EvolutionPanel from './EvolutionPanel'
import IASummaryWidget from './IASummaryWidget'
import IndicesCard from './IndicesCard'
import PerformersCards from './PerformersCards'
import RoiConcentrationCards from './RoiConcentrationCards'

export interface DashboardWidgetsProps {
  metrics: DashboardMetrics
  period: number
  widgets: readonly WidgetId[]
  onMove: (from: number, to: number) => void
  crowdfunding: CrowdfundingSummary | undefined
  crowdfundingFailed: boolean
  benchmarks: BenchmarkSeries[] | undefined
  showBenchmarks: boolean
  onToggleBenchmarks: () => void
  livePrices: Record<string, { price: number }>
  privacyMode: boolean
  money: Money
}

function variation(metrics: DashboardMetrics, period: number) {
  if (period === 1) return { change: metrics.daily_change, percent: metrics.daily_change_percent }
  return { change: metrics.period_change ?? 0, percent: metrics.period_change_percent ?? 0 }
}

function renderWidget(id: WidgetId, props: DashboardWidgetsProps): ReactNode {
  const { metrics, period, crowdfunding, privacyMode, money } = props
  const label = labelOf(period)
  const { change, percent } = variation(metrics, period)
  const positive = metrics.net_gain_loss >= 0
  switch (id) {
    case 'metrics':
      return (
        <DashboardMetricsRow
          totalValue={metrics.total_value}
          assetsCount={metrics.assets_count}
          netCapital={metrics.net_capital}
          totalInvested={metrics.total_invested}
          netGainLoss={metrics.net_gain_loss}
          netGainLossPercent={metrics.net_gain_loss_percent}
          isPositive={positive}
          dailyChange={change}
          dailyChangePercent={percent}
          periodTwrPercent={period === 1 ? undefined : metrics.period_twr_percent ?? undefined}
          isDailyPositive={change >= 0}
          portfoliosCount={metrics.portfolios_count}
          selectedPeriod={period}
          availableLiquidity={metrics.available_liquidity}
          privacyMode={privacyMode}
        />
      )
    case 'ia-summary':
      return <IASummaryWidget />
    case 'munitions':
      return <DashboardMunitionsCard availableLiquidity={metrics.available_liquidity} totalValue={metrics.total_value} privacyMode={privacyMode} />
    case 'earn':
      return metrics.earn_summary ? <DashboardEarnCard earnSummary={metrics.earn_summary} privacyMode={privacyMode} /> : null
    case 'crowdfunding':
      if (props.crowdfundingFailed) return <CrowdfundingUnavailable />
      if (!crowdfunding || (crowdfunding.active_count === 0 && crowdfunding.completed_count === 0)) return null
      return <CrowdfundingCard summary={crowdfunding} money={money} />
    case 'pnl':
      return <DashboardPnlCard pnlBreakdown={metrics.advanced_metrics.pnl_breakdown} periodLabel="Depuis le début" privacyMode={privacyMode} totalDividendIncome={metrics.total_dividend_income} totalReturn={metrics.total_return} />
    case 'risk':
      return <DashboardRiskCards riskMetrics={metrics.advanced_metrics.risk_metrics} periodLabel={label} privacyMode={privacyMode} />
    case 'allocation-drift':
      return <AllocationDriftCard />
    case 'roi-concentration':
      return <RoiConcentrationCards advanced={metrics.advanced_metrics} money={money} />
    case 'indices':
      if (metrics.index_comparison.length === 0) return null
      return <IndicesCard indices={metrics.index_comparison} period={period} livePrices={props.livePrices} portfolioPercent={percent} money={money} />
    case 'charts':
      return (
        <EvolutionPanel
          history={metrics.historical_data}
          assets={metrics.asset_allocation}
          period={period}
          periodLabel={label}
          positive={positive}
          benchmarks={props.benchmarks}
          showBenchmarks={props.showBenchmarks}
          onToggleBenchmarks={props.onToggleBenchmarks}
          money={money}
          privacyMode={privacyMode}
        />
      )
    case 'currency-exposure':
      if (!metrics.currency_exposure || metrics.currency_exposure.length === 0) return null
      return (
        <Card elevation="raised">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Exposition Devises
            </CardTitle>
          </CardHeader>
          <CardContent>
            <CurrencyExposureChart data={metrics.currency_exposure} />
          </CardContent>
        </Card>
      )
    case 'allocation-transactions-alerts':
      return <AllocationGrid metrics={metrics} periodLabel={label} money={money} />
    case 'performers':
      return <PerformersCards top={metrics.top_performers} worst={metrics.worst_performers} periodLabel={label} livePrices={props.livePrices} privacyMode={privacyMode} money={money} />
    default:
      return null
  }
}

export default function DashboardWidgets(props: DashboardWidgetsProps) {
  const dragIndex = useRef<number | null>(null)
  const drop = (to: number) => {
    if (dragIndex.current !== null && dragIndex.current !== to) props.onMove(dragIndex.current, to)
    dragIndex.current = null
  }
  return (
    <div className="space-y-6 pl-6">
      {props.widgets.map((id, index) => {
        const content = renderWidget(id, props)
        if (!content) return null
        return (
          <DraggableWidget key={id} id={id} index={index} onDragStart={(from) => { dragIndex.current = from }} onDrop={drop}>
            {content}
          </DraggableWidget>
        )
      })}
    </div>
  )
}
