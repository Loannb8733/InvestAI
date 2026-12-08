import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import StatCard from '@/components/ui/stat-card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { usePortfolioMetrics, useFees } from '../../queries'
import FeeDrag from './FeeDrag'
import MonthlyBars from './MonthlyBars'
import { Loader, SectionEmptyState } from './shared'

export default function FeesSection() {
  const { data, isLoading } = useFees()
  const { data: metrics } = usePortfolioMetrics()

  if (isLoading) return <Loader />

  if (!data || data.total_fees === 0) {
    return <SectionEmptyState message="Aucun frais enregistré" />
  }

  const portfolioValue = metrics?.total_value ?? 0
  const annualFees = (data.avg_monthly_fee ?? 0) * 12
  const feeRate = portfolioValue > 0 ? annualFees / portfolioValue : null

  const exchangeData = Object.entries(data.by_exchange ?? {}).map(([name, value]) => ({
    name,
    fees: value,
  }))

  return (
    <div className="space-y-4">
      <SpotlightGroup className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total des frais</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-medium text-loss">{formatCurrency(data.total_fees)}</div>
            <p className="text-xs text-muted-foreground">{data.nb_transactions_with_fees} transactions</p>
          </CardContent>
        </Card>
        <StatCard
          className="spot-card"
          label="Moyenne mensuelle"
          value={data.avg_monthly_fee}
          format={formatCurrency}
          hint="par mois"
        />
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Top exchange</CardTitle>
          </CardHeader>
          <CardContent>
            {exchangeData.length > 0 ? (
              <>
                <div className="text-2xl font-serif font-medium">{exchangeData[0].name}</div>
                <p className="text-xs text-muted-foreground">{formatCurrency(exchangeData[0].fees)}</p>
              </>
            ) : (
              <div className="text-muted-foreground">—</div>
            )}
          </CardContent>
        </Card>
      </SpotlightGroup>

      {feeRate !== null && <FeeDrag portfolioValue={portfolioValue} feeRate={feeRate} />}

      <div className="grid gap-4 lg:grid-cols-2">
        <MonthlyBars title="Frais par mois" byMonth={data.by_month} seriesKey="fees" chartColor="--chart-4" />

        <Card elevation="raised">
          <CardHeader>
            <CardTitle>Frais par exchange</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {exchangeData.map((item) => (
                <div key={item.name} className="flex items-center justify-between">
                  <span className="text-sm font-medium">{item.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-loss rounded-full"
                        style={{ width: `${data.total_fees > 0 ? Math.min(100, (item.fees / data.total_fees) * 100) : 0}%` }}
                      />
                    </div>
                    <span className="text-sm font-mono w-20 text-right">{formatCurrency(item.fees)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
