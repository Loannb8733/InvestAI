import { useId } from 'react'
import { ResponsiveLine, type LineSeries } from '@nivo/line'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import type { DcaPoint } from '../../types'
import { axisMoney, money, monthLabel } from './format'

const DCA_LABELS: Record<string, string> = { invested: 'Investi', value: 'Valeur' }

function tickValues(chartData: DcaPoint[]) {
  if (chartData.length === 0) return [] as string[]
  const target = Math.min(6, chartData.length)
  const step = Math.max(1, Math.floor(chartData.length / target))
  return chartData.filter((_, i) => i % step === 0).map((m) => monthLabel(m.month))
}

export default function DcaChart({ chartData }: { chartData: DcaPoint[] }) {
  const { theme, color } = useNivoTheme()
  const uid = useId().replace(/:/g, '')
  const dcaSeries: LineSeries[] = [
    { id: 'invested', data: chartData.map((m) => ({ x: monthLabel(m.month), y: m.invested })) },
    { id: 'value', data: chartData.map((m) => ({ x: monthLabel(m.month), y: m.value })) },
  ]
  const dcaColors: Record<string, string> = {
    invested: color('--muted-foreground'),
    value: color('--chart-3'),
  }

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Évolution : montant investi et valeur</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <ResponsiveLine
            data={dcaSeries}
            theme={theme}
            margin={{ top: 28, right: 16, bottom: 28, left: 56 }}
            xScale={{ type: 'point' }}
            yScale={{ type: 'linear', min: 'auto', max: 'auto', stacked: false }}
            curve="monotoneX"
            colors={(s) => dcaColors[s.id as string]}
            lineWidth={2}
            enablePoints={false}
            enableGridX={false}
            enableArea
            areaOpacity={1}
            defs={[
              {
                id: `${uid}-value`,
                type: 'linearGradient',
                colors: [
                  { offset: 0, color: dcaColors.value, opacity: 0.3 },
                  { offset: 100, color: dcaColors.value, opacity: 0 },
                ],
              },
            ]}
            fill={[
              { match: { id: 'value' }, id: `${uid}-value` },
              { match: { id: 'invested' }, id: 'none' },
            ]}
            axisBottom={{ tickSize: 0, tickPadding: 8, tickValues: tickValues(chartData) }}
            axisLeft={{ tickSize: 0, tickPadding: 6, format: axisMoney }}
            enableSlices="x"
            sliceTooltip={({ slice }) => (
              <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                <p className="mb-1.5 text-xs text-muted-foreground">{slice.points[0]?.data.x as string}</p>
                {slice.points.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2">
                      <span
                        className="h-2 w-2 rounded-[2px]"
                        style={{ backgroundColor: dcaColors[p.seriesId as string] }}
                      />
                      <span className="text-xs text-muted-foreground">
                        {DCA_LABELS[p.seriesId as string] ?? p.seriesId}
                      </span>
                    </span>
                    <span className="font-mono text-sm tabular-nums">
                      {money(p.data.y as number)}
                    </span>
                  </div>
                ))}
              </div>
            )}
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
                data: [
                  { id: 'value', label: DCA_LABELS.value, color: dcaColors.value },
                  { id: 'invested', label: DCA_LABELS.invested, color: dcaColors.invested },
                ],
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
