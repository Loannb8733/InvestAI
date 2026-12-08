import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import StatCard from '@/components/ui/stat-card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { usePortfolioMetrics, useFees } from '../../queries'
import type { FeesAnalysis } from '../../types'
import FeeDrag from './FeeDrag'
import MonthlyBars from './MonthlyBars'
import { money } from './format'
import { Loader, SectionEmptyState, SectionError } from './shared'

function unconvertedNote(count: number) {
  if (count <= 0) return null
  return `Dont ${count} frais dans une autre devise, comptés sans conversion : total approximatif.`
}

function FeesByPlatform({ data, platforms }: { data: FeesAnalysis; platforms: { name: string; fees: number }[] }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Frais par plateforme</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {platforms.map((item) => (
            <div key={item.name} className="flex items-center justify-between">
              <span className="text-sm font-medium">{item.name}</span>
              <div className="flex items-center gap-2">
                <div className="w-32 h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-loss rounded-full"
                    style={{ width: `${data.total_fees > 0 ? Math.min(100, (item.fees / data.total_fees) * 100) : 0}%` }}
                  />
                </div>
                <span className="text-sm font-mono w-20 text-right">{money(item.fees)}</span>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

export default function FeesSection() {
  const { data, isLoading, isError, isFetching, refetch } = useFees()
  const { data: metrics, isError: metricsFailed } = usePortfolioMetrics()

  if (isLoading) return <Loader />

  if (isError && !data) {
    return <SectionError title="Impossible de charger tes frais" retrying={isFetching} onRetry={() => refetch()} />
  }

  if (!data || data.total_fees === 0) {
    return <SectionEmptyState message="Aucun frais enregistré" />
  }

  const portfolioValue = metrics?.total_value ?? 0
  const annualFees = (data.avg_monthly_fee ?? 0) * 12
  const feeRate = portfolioValue > 0 ? annualFees / portfolioValue : null
  const note = unconvertedNote(data.nb_frais_non_convertis ?? 0)

  const platforms = Object.entries(data.by_exchange ?? {}).map(([name, value]) => ({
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
            <div className="text-2xl font-serif font-medium text-loss">{money(data.total_fees)}</div>
            <p className="text-xs text-muted-foreground">{data.nb_transactions_with_fees} transactions</p>
            {note && <p className="text-xs text-warning mt-1">{note}</p>}
          </CardContent>
        </Card>
        <StatCard
          className="spot-card"
          label="Moyenne mensuelle"
          value={data.avg_monthly_fee}
          format={money}
          hint="par mois"
        />
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Plateforme la plus coûteuse</CardTitle>
          </CardHeader>
          <CardContent>
            {platforms.length > 0 ? (
              <>
                <div className="text-2xl font-serif font-medium">{platforms[0].name}</div>
                <p className="text-xs text-muted-foreground">{money(platforms[0].fees)}</p>
              </>
            ) : (
              <div className="text-muted-foreground">—</div>
            )}
          </CardContent>
        </Card>
      </SpotlightGroup>

      {feeRate !== null && <FeeDrag portfolioValue={portfolioValue} feeRate={feeRate} />}
      {metricsFailed && (
        <p className="text-xs text-muted-foreground">Valeur du portefeuille indisponible : le poids des frais n’est pas estimé.</p>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <MonthlyBars title="Frais par mois" byMonth={data.by_month} seriesKey="fees" chartColor="--chart-4" />
        <FeesByPlatform data={data} platforms={platforms} />
      </div>
    </div>
  )
}
