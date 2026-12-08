import { ResponsiveBar } from '@nivo/bar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { axisMoney, money, monthLabel } from './format'

interface Props {
  title: string
  byMonth: Record<string, number> | undefined
  seriesKey: string
  chartColor: string
}

export default function MonthlyBars({ title, byMonth, seriesKey, chartColor }: Props) {
  const { theme, color } = useNivoTheme()
  const monthlyData = Object.entries(byMonth ?? {}).map(([month, value]) => ({
    month: monthLabel(month),
    [seriesKey]: value,
  }))

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveBar
            data={monthlyData}
            keys={[seriesKey]}
            indexBy="month"
            theme={theme}
            margin={{ top: 12, right: 16, bottom: 32, left: 56 }}
            padding={0.3}
            colors={() => color(chartColor)}
            borderRadius={4}
            enableLabel={false}
            enableGridY
            axisBottom={{ tickSize: 0, tickPadding: 8 }}
            axisLeft={{ tickSize: 0, tickPadding: 6, format: axisMoney }}
            valueScale={{ type: 'linear' }}
            tooltip={({ indexValue, value }) => (
              <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                <p className="mb-0.5 text-xs text-muted-foreground">{indexValue}</p>
                <p className="font-mono text-sm tabular-nums">{money(value)}</p>
              </div>
            )}
            animate
            motionConfig="gentle"
          />
        </div>
      </CardContent>
    </Card>
  )
}
