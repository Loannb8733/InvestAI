import { ResponsiveLine, type CommonCustomLayerProps, type LineSeries } from '@nivo/line'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { DCAResult } from '../types'

interface Props {
  result: DCAResult
  formatCurrency: (v: number) => string
}

export default function DcaChart({ result, formatCurrency }: Props) {
  const { theme, color } = useNivoTheme()
  const cDca = color('--chart-2')
  const cLump = color('--chart-1')
  const cInvested = color('--muted-foreground')
  const dcaData = result.projections
  const series: LineSeries[] = [
    { id: 'current_value', data: dcaData.map((d) => ({ x: String(d.period), y: d.current_value })) },
  ]
  const BandLayer = ({ xScale, yScale }: CommonCustomLayerProps<LineSeries>) => {
    const sx = xScale as (v: string) => number
    const sy = yScale as (v: number) => number
    const upper = dcaData.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(String(d.period))},${sy(d.current_value_p90)}`)
    const lower = [...dcaData].reverse().map((d) => `L${sx(String(d.period))},${sy(d.current_value_p10)}`)
    return <path d={`${upper.join(' ')} ${lower.join(' ')} Z`} fill={cDca} opacity={0.15} stroke="none" />
  }
  const DashedLinesLayer = ({ xScale, yScale }: CommonCustomLayerProps<LineSeries>) => {
    const sx = xScale as (v: string) => number
    const sy = yScale as (v: number) => number
    const path = (key: 'lump_sum_value' | 'total_invested') =>
      dcaData.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(String(d.period))},${sy(d[key])}`).join(' ')
    return (
      <>
        <path d={path('lump_sum_value')} fill="none" stroke={cLump} strokeWidth={2} strokeDasharray="5 5" />
        <path d={path('total_invested')} fill="none" stroke={cInvested} strokeWidth={1.5} strokeDasharray="3 3" />
      </>
    )
  }

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Progressif (DCA) ou en une fois</CardTitle>
        <CardDescription>
          Trajectoires médianes sur {result.n_paths ?? 500} scénarios simulés —
          bande p10-p90 pour le DCA
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-80">
          <ResponsiveLine
            data={series}
            theme={theme}
            margin={{ top: 12, right: 16, bottom: 28, left: 56 }}
            xScale={{ type: 'point' }}
            yScale={{ type: 'linear', min: 'auto', max: 'auto', stacked: false }}
            curve="monotoneX"
            colors={[cDca]}
            lineWidth={2}
            enablePoints={false}
            enableGridX={false}
            axisBottom={{ tickSize: 0, tickPadding: 8 }}
            axisLeft={{ tickSize: 0, tickPadding: 6, format: (v) => `${((v as number) / 1000).toFixed(0)}k` }}
            layers={['grid', 'axes', BandLayer, DashedLinesLayer, 'lines', 'slices']}
            enableSlices="x"
            sliceTooltip={({ slice }) => {
              const period = slice.points[0]?.data.x as string
              const point = dcaData.find((d) => String(d.period) === period)
              if (!point) return null
              const rows = [
                { label: 'DCA (médiane)', value: point.current_value, color: cDca },
                { label: 'DCA p10-p90', value: null, color: cDca },
                { label: 'En une fois (médiane)', value: point.lump_sum_value, color: cLump },
                { label: 'Capital investi', value: point.total_invested, color: cInvested },
              ]
              return (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                  <p className="mb-1.5 text-xs text-muted-foreground">Période {period}</p>
                  {rows.map((r) => (
                    <div key={r.label} className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: r.color }} />
                        <span className="text-xs text-muted-foreground">{r.label}</span>
                      </span>
                      <span className="font-mono text-sm tabular-nums">
                        {r.value !== null
                          ? formatCurrency(r.value)
                          : `${formatCurrency(point.current_value_p10)} – ${formatCurrency(point.current_value_p90)}`}
                      </span>
                    </div>
                  ))}
                </div>
              )
            }}
            legends={[
              {
                anchor: 'top-right',
                direction: 'row',
                translateY: -12,
                itemWidth: 130,
                itemHeight: 18,
                symbolSize: 10,
                symbolShape: 'circle',
                itemTextColor: color('--muted-foreground'),
                data: [
                  { id: 'current_value', label: 'DCA (médiane)', color: cDca },
                  { id: 'lump_sum_value', label: 'En une fois (médiane)', color: cLump },
                  { id: 'total_invested', label: 'Capital investi', color: cInvested },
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
