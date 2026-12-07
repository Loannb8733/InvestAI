import { ResponsiveLine, type CommonCustomLayerProps, type LineSeries } from '@nivo/line'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatSignedPercent } from '@/features/portfolio/format'
import type { MonteCarloData } from '../types'

const formatPercentile = (value: number) => formatSignedPercent(Math.round(value), 0)

export default function MonteCarloChart({ result }: { result: MonteCarloData }) {
  const { theme, color } = useNivoTheme()
  const bands = [
    { label: 'P5 (pessimiste)', value: result.percentiles.p5, fill: 'oklch(var(--chart-4))' },
    { label: 'P25', value: result.percentiles.p25, fill: 'oklch(var(--chart-1))' },
    { label: 'P50 (médian)', value: result.percentiles.p50, fill: 'oklch(var(--chart-5))' },
    { label: 'P75', value: result.percentiles.p75, fill: 'oklch(var(--chart-3))' },
    { label: 'P95 (optimiste)', value: result.percentiles.p95, fill: 'oklch(var(--chart-3))' },
  ]
  const fanColors = [color('--chart-4'), color('--chart-1'), color('--chart-5'), color('--chart-3'), color('--chart-3')]
  const series: LineSeries[] = [{ id: 'mc', data: bands.map((d) => ({ x: d.label, y: d.value })) }]
  const DotsLayer = ({ xScale, yScale }: CommonCustomLayerProps<LineSeries>) => {
    const sx = xScale as (v: string) => number
    const sy = yScale as (v: number) => number
    return (
      <>
        {bands.map((d, i) => (
          <circle
            key={d.label}
            cx={sx(d.label)}
            cy={sy(d.value)}
            r={8}
            fill={fanColors[i]}
            stroke={color('--popover')}
            strokeWidth={2}
          />
        ))}
      </>
    )
  }

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Fuseau de probabilité Monte Carlo</CardTitle>
        <CardDescription>Distribution des rendements : P5 (pessimiste) à P95 (optimiste)</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <ResponsiveLine
            data={series}
            theme={theme}
            margin={{ left: 56, right: 24, top: 10, bottom: 60 }}
            xScale={{ type: 'point' }}
            yScale={{ type: 'linear', min: 'auto', max: 'auto' }}
            enablePoints={false}
            enableGridX={false}
            colors={['transparent']}
            axisBottom={{ tickSize: 0, tickPadding: 8, tickRotation: -20 }}
            axisLeft={{ tickSize: 0, tickPadding: 8, format: (v) => `${(v as number) > 0 ? '+' : ''}${v}%` }}
            layers={['grid', 'axes', 'lines', DotsLayer, 'mesh']}
            tooltip={({ point }) => (
              <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                <p className="text-xs text-muted-foreground">{point.data.x as string}</p>
                <span className="font-mono text-sm tabular-nums">{formatPercentile(point.data.y as number)}</span>
              </div>
            )}
            animate
            motionConfig="gentle"
          />
        </div>

        <div className="mt-4 space-y-2">
          {bands.map((d) => (
            <div key={d.label} className="flex items-center gap-3">
              <span className="text-xs text-muted-foreground w-28 text-right">{d.label}</span>
              <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden relative">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.min(Math.max((d.value + 100) / 2, 0), 100)}%`,
                    backgroundColor: d.fill,
                    opacity: 0.7,
                  }}
                />
              </div>
              <span className={`text-sm font-medium w-16 text-right ${d.value >= 0 ? 'text-gain' : 'text-loss'}`}>
                {formatPercentile(d.value)}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
