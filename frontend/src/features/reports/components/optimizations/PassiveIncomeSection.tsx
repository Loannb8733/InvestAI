import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import StatCard from '@/components/ui/stat-card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { usePassiveIncome } from '../../queries'
import type { PassiveIncome } from '../../types'
import MonthlyBars from './MonthlyBars'
import { money } from './format'
import { Loader, SectionEmptyState, SectionError } from './shared'

const TYPE_LABELS: Record<string, string> = {
  staking_reward: 'Récompenses de staking',
  airdrop: 'Airdrops',
  dividend: 'Dividendes',
  interest: 'Intérêts',
}

function IncomeBreakdown({ data }: { data: PassiveIncome }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Par type</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {Object.entries(data.by_type ?? {}).map(([type, value]) => (
            <div key={type} className="flex items-center justify-between">
              <span className="text-sm font-medium">{TYPE_LABELS[type] || type}</span>
              <span className="text-sm font-mono text-gain">{money(value)}</span>
            </div>
          ))}
          {Object.keys(data.by_asset ?? {}).length > 0 && (
            <>
              <div className="border-t pt-3 mt-3">
                <p className="text-xs text-muted-foreground mb-2">Par actif :</p>
                {Object.entries(data.by_asset ?? {}).map(([sym, val]) => (
                  <div key={sym} className="flex items-center justify-between py-1">
                    <span className="text-sm">{sym}</span>
                    <span className="text-xs font-mono">{money(val)}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

export default function PassiveIncomeSection() {
  const { data, isLoading, isError, isFetching, refetch } = usePassiveIncome()

  if (isLoading) return <Loader />

  if (isError && !data) {
    return <SectionError title="Impossible de charger tes revenus passifs" retrying={isFetching} onRetry={() => refetch()} />
  }

  if (!data || data.nb_events === 0) {
    return <SectionEmptyState message="Aucun revenu passif enregistré" />
  }

  return (
    <div className="space-y-4">
      <SpotlightGroup className="grid gap-4 grid-cols-1 sm:grid-cols-3">
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total revenus passifs</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-medium text-gain">{money(data.total_income)}</div>
            <p className="text-xs text-muted-foreground">
              {data.nb_events} versements
              {data.nb_sans_cours > 0 && ` dont ${data.nb_sans_cours} sans cours, non comptés`}
            </p>
          </CardContent>
        </Card>
        <StatCard
          className="spot-card"
          label="Moyenne mensuelle"
          value={data.avg_monthly}
          format={money}
          hint="par mois"
        />
        <Card elevation="raised" className="spot-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Projection annuelle</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-serif font-medium text-accent">{money(data.projected_annual)}</div>
            <p className="text-xs text-muted-foreground">basé sur les 3 derniers mois</p>
          </CardContent>
        </Card>
      </SpotlightGroup>

      <div className="grid gap-4 lg:grid-cols-2">
        <MonthlyBars title="Revenus par mois" byMonth={data.by_month} seriesKey="income" chartColor="--chart-3" />
        <IncomeBreakdown data={data} />
      </div>
    </div>
  )
}
