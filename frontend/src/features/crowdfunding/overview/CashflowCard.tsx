import type { UseQueryResult } from '@tanstack/react-query'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import QueryErrorState from '@/components/ui/query-error-state'
import { formatCurrency } from '@/lib/utils'
import { ResponsiveBar } from '@nivo/bar'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import type { CashflowMonth } from '../types'
import { useMoney } from '../useMoney'

const formatMonthLabel = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' })
}

function comingMonths(count: number) {
  const now = new Date()
  return Array.from({ length: count }, (_, i) => {
    const dt = new Date(now.getFullYear(), now.getMonth() + i, 1)
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`
  })
}

const within = (cashflows: CashflowMonth[], count: number) => {
  const months = comingMonths(count)
  return cashflows.filter((m) => months.includes(m.month))
}

function MonthTooltip({ month: m }: { month: CashflowMonth }) {
  const { money } = useMoney()
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
      <p className="text-xs font-medium">{formatMonthLabel(m.month)}</p>
      <p className="mt-0.5 font-mono text-sm tabular-nums">
        {money(m.total)}
      </p>
      <p className="text-xs text-muted-foreground">
        capital {money(m.expected_capital)} · intérêts nets{' '}
        {money(m.expected_interest)}
      </p>
      {m.projects.length > 0 && (
        <div className="mt-1 space-y-0.5 border-t border-border pt-1">
          {m.projects.map((p) => (
            <div
              key={p.name}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <span className="max-w-[160px] truncate text-muted-foreground">
                {p.name}
              </span>
              <span className="font-mono tabular-nums">
                {money(p.amount)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function CashflowBody({ schedule }: { schedule: UseQueryResult<CashflowMonth[]> }) {
  const { theme, color } = useNivoTheme()
  const { money, currency } = useMoney()
  if (schedule.isLoading) {
    return (
      <p aria-busy="true" className="text-muted-foreground text-center py-8">
        Chargement de l’échéancier…
      </p>
    )
  }
  if (schedule.isError && !schedule.data) {
    return (
      <QueryErrorState
        onRetry={() => schedule.refetch()}
        busy={schedule.isFetching}
        title="Impossible de charger l’échéancier"
        description="Les échéances à venir n’ont pas pu être chargées. Réessaie dans un instant."
      />
    )
  }
  const cashflows = schedule.data ?? []
  const upcomingCashflows = within(cashflows, 12)
  const cashflowChartData = upcomingCashflows.map((m) => ({
    month: m.month,
    Capital: m.expected_capital,
    'Intérêts (nets)': m.expected_interest,
  }))
  const cashflowByMonth = new Map(upcomingCashflows.map((m) => [m.month, m]))
  const next3MonthsTotal = within(cashflows, 3).reduce((s, m) => s + m.total, 0)

  return cashflowChartData.length > 0 ? (
    <>
      <div className="h-[280px]">
        <ResponsiveBar
          data={cashflowChartData}
          keys={['Capital', 'Intérêts (nets)']}
          indexBy="month"
          groupMode="stacked"
          theme={theme}
          margin={{ top: 28, right: 16, bottom: 40, left: 56 }}
          padding={0.25}
          colors={({ id }) =>
            id === 'Capital' ? color('--chart-1') : color('--chart-3')
          }
          borderRadius={3}
          enableLabel={false}
          enableGridY
          axisBottom={{ tickSize: 0, tickPadding: 8, format: formatMonthLabel }}
          axisLeft={{ tickSize: 0, tickPadding: 6, format: (v) => formatCurrency(Number(v), currency, { maximumFractionDigits: 0 }) }}
          valueScale={{ type: 'linear' }}
          tooltip={({ indexValue }) => {
            const m = cashflowByMonth.get(String(indexValue))
            if (!m) return <></>
            return <MonthTooltip month={m} />
          }}
          legends={[
            {
              anchor: 'top-right',
              direction: 'row',
              translateY: -22,
              itemWidth: 90,
              itemHeight: 18,
              symbolSize: 10,
              symbolShape: 'circle',
              itemTextColor: color('--muted-foreground'),
              dataFrom: 'keys',
            },
          ]}
          animate
          motionConfig="gentle"
        />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        Prochains 3 mois :{' '}
        <span className="font-medium text-foreground">
          {money(next3MonthsTotal)}
        </span>{' '}
        <span className="text-xs">(nets d'impôt)</span>
      </p>
    </>
  ) : (
    <p className="text-muted-foreground text-center py-8">
      Aucune échéance à venir — l'échéancier se génère automatiquement à la création
      ou à la mise à jour d'un projet.
    </p>
  )
}

export default function CashflowCard({ schedule }: { schedule: UseQueryResult<CashflowMonth[]> }) {
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Cash-flows à venir</CardTitle>
        <p className="text-xs text-muted-foreground">
          échéances contractuelles non encaissées, montants nets d'impôt — 12 prochains mois
        </p>
      </CardHeader>
      <CardContent>
        <CashflowBody schedule={schedule} />
      </CardContent>
    </Card>
  )
}
