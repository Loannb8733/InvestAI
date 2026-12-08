import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { useMoney } from '../useMoney'
import { ResponsiveBar } from '@nivo/bar'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import type { CrowdfundingPerformanceItem } from '../types'
import { INTEREST_CHART_SERIES, LEGEND_ITEM_WIDTH } from './chartSeries'

export default function InterestChart({ projects }: { projects: CrowdfundingPerformanceItem[] }) {
  const { theme, color } = useNivoTheme()
  const { money, currency } = useMoney()
  const chartData = projects
    .filter((p) => p.status !== 'completed')
    .map((p) => ({
      name: p.project_name || p.platform,
      'Intérêts projetés (bruts)': p.projected_interest_gross ?? 0,
      'Intérêts perçus': p.interest_earned ?? 0,
    }))

  if (chartData.length === 0) return null

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Intérêts projetés vs perçus par projet</CardTitle>
        <p className="text-xs text-muted-foreground">montants bruts de fiscalité</p>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveBar
            data={chartData}
            keys={INTEREST_CHART_SERIES.map((s) => s.key)}
            indexBy="name"
            groupMode="grouped"
            theme={theme}
            margin={{ top: 28, right: 16, bottom: 40, left: 56 }}
            padding={0.25}
            innerPadding={4}
            colors={({ id }) =>
              id === INTEREST_CHART_SERIES[0].key ? color('--primary', 0.3) : color('--chart-3')
            }
            borderRadius={4}
            enableLabel={false}
            enableGridY
            axisBottom={{ tickSize: 0, tickPadding: 8 }}
            axisLeft={{ tickSize: 0, tickPadding: 6, format: (v) => formatCurrency(Number(v), currency, { maximumFractionDigits: 0 }) }}
            valueScale={{ type: 'linear' }}
            tooltip={({ id, value, indexValue, color: barColor }) => (
              <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                <p className="text-xs font-medium">{indexValue}</p>
                <span className="mt-0.5 flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-[2px]"
                    style={{ backgroundColor: barColor }}
                  />
                  <span className="text-xs text-muted-foreground">{id}</span>
                </span>
                <p className="mt-0.5 font-mono text-sm tabular-nums">
                  {money(value)}
                </p>
              </div>
            )}
            legends={[
              {
                anchor: 'top-right',
                direction: 'row',
                translateY: -22,
                itemWidth: LEGEND_ITEM_WIDTH,
                itemHeight: 18,
                symbolSize: 10,
                symbolShape: 'circle',
                itemTextColor: color('--muted-foreground'),
                dataFrom: 'keys',
                data: INTEREST_CHART_SERIES.map((serie, i) => ({
                  id: serie.key,
                  label: serie.label,
                  color: i === 0 ? color('--primary', 0.3) : color('--chart-3'),
                })),
              },
            ]}
            animate
            motionConfig="gentle"
          />
        </div>
      </CardContent>
    </Card>
  )
}
