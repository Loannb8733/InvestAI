import { useMemo } from 'react'
import { ResponsiveBar } from '@nivo/bar'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import type { RebalancingData } from '../../types'
import { classLabel, percent, wholePercent } from './format'

export default function AllocationChart({ data }: { data: RebalancingData }) {
  const { theme, color } = useNivoTheme()
  const chartData = useMemo(
    () =>
      data.categories.map((cat) => ({
        name: classLabel(cat.category),
        category: cat.category,
        Actuel: cat.current_pct,
        Cible: cat.target_pct,
      })),
    [data],
  )

  return (
    <Card>
      <CardHeader>
        <CardTitle>Allocation actuelle et cible</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[300px]">
          <ResponsiveBar
            data={chartData}
            keys={['Actuel', 'Cible']}
            indexBy="name"
            groupMode="grouped"
            theme={theme}
            margin={{ top: 28, right: 16, bottom: 40, left: 48 }}
            padding={0.25}
            innerPadding={4}
            colors={({ id }) => (id === 'Actuel' ? color('--chart-2') : color('--chart-3'))}
            borderRadius={4}
            enableLabel={false}
            enableGridY
            axisBottom={{ tickSize: 0, tickPadding: 8 }}
            axisLeft={{ tickSize: 0, tickPadding: 6, format: (v) => wholePercent(Number(v)) }}
            valueScale={{ type: 'linear' }}
            tooltip={({ id, value, color: barColor }) => (
              <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                <span className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 rounded-[2px]"
                    style={{ backgroundColor: barColor }}
                  />
                  <span className="text-xs text-muted-foreground">{id}</span>
                </span>
                <p className="mt-0.5 font-mono text-sm tabular-nums">{percent(value)}</p>
              </div>
            )}
            legends={[
              {
                anchor: 'top-right',
                direction: 'row',
                translateY: -22,
                itemWidth: 70,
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
      </CardContent>
    </Card>
  )
}
