import { ResponsiveLine, type LineSeries, type CommonCustomLayerProps } from '@nivo/line'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { formatCurrency } from '@/lib/utils'
import { formatPrice } from '../chart'
import type { AssetPrediction, ChartPoint } from '../types'

type SeriesKey = 'price' | 'actual' | 'predicted_past' | 'confidence_high' | 'confidence_low'

const SERIES_LABELS: Record<string, string> = {
  confidence_high: 'Borne haute',
  confidence_low: 'Borne basse',
  price: 'Prix prédit',
  actual: 'Prix réel',
  predicted_past: 'Prédiction passée',
}

interface ProjectionChartProps {
  prediction: AssetPrediction
  points: ChartPoint[]
  showSupportResistance: boolean
  showReality: boolean
}

function yBounds(points: ChartPoint[]) {
  const prices = points.flatMap((d) => [d.confidence_high, d.confidence_low, d.actual, d.price].filter((v): v is number => v != null))
  if (prices.length === 0) return { yMin: 0, yMax: 100 }
  const min = Math.min(...prices)
  const max = Math.max(...prices)
  const range = max - min || max * 0.1 || 1
  return { yMin: Math.max(0, min - range * 0.1), yMax: max + range * 0.1 }
}

function tickValues(points: ChartPoint[]) {
  const dates = points.map((d) => d.date)
  const step = Math.max(1, Math.floor(dates.length / Math.min(6, dates.length)))
  return dates.filter((_, i) => i % step === 0)
}

export default function ProjectionChart({ prediction, points, showSupportResistance, showReality }: ProjectionChartProps) {
  const { theme, color } = useNivoTheme()
  const cBand = color('--chart-5')
  const cPrice = color('--chart-5')
  const cActual = color('--chart-3')
  const cPast = color('--muted-foreground')
  const cSupport = color('--chart-4')
  const cResistance = color('--chart-3')
  const { yMin, yMax } = yBounds(points)

  const valued = (key: SeriesKey) => points.filter((d) => d[key] != null)
  const seriesFor = (key: SeriesKey) => ({ id: key, data: valued(key).map((d) => ({ x: d.date, y: d[key] as number })) })
  const series: LineSeries[] = [
    seriesFor('confidence_high'),
    seriesFor('confidence_low'),
    seriesFor('price'),
    ...(showReality ? [seriesFor('actual'), seriesFor('predicted_past')] : []),
  ]

  const BandLayer = ({ xScale, yScale }: CommonCustomLayerProps<LineSeries>) => {
    const sx = xScale as (v: string) => number
    const sy = yScale as (v: number) => number
    const band = points.filter((d) => d.confidence_high != null && d.confidence_low != null)
    if (band.length < 2) return null
    const top = band.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(d.date)},${sy(d.confidence_high as number)}`)
    const bottom = [...band].reverse().map((d) => `L${sx(d.date)},${sy(d.confidence_low as number)}`)
    return <path d={`${top.join(' ')} ${bottom.join(' ')} Z`} fill={cBand} fillOpacity={0.12} />
  }

  const LinesLayer = ({ xScale, yScale }: CommonCustomLayerProps<LineSeries>) => {
    const sx = xScale as (v: string) => number
    const sy = yScale as (v: number) => number
    const path = (key: 'price' | 'actual' | 'predicted_past') =>
      valued(key).map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(d.date)},${sy(d[key] as number)}`).join(' ')
    return (
      <>
        <path d={path('price')} fill="none" stroke={cPrice} strokeWidth={2} strokeDasharray="6 3" />
        {showReality && (
          <>
            <path d={path('predicted_past')} fill="none" stroke={cPast} strokeWidth={1.5} strokeDasharray="4 3" />
            <path d={path('actual')} fill="none" stroke={cActual} strokeWidth={2.5} />
            {valued('actual').map((d) => (
              <circle key={d.date} cx={sx(d.date)} cy={sy(d.actual as number)} r={3} fill={cActual} />
            ))}
          </>
        )}
      </>
    )
  }

  const RefLinesLayer = ({ yScale, innerWidth }: CommonCustomLayerProps<LineSeries>) => {
    if (!showSupportResistance) return null
    const sy = yScale as (v: number) => number
    const line = (y: number, stroke: string, label: string) => (
      <g>
        <line x1={0} x2={innerWidth} y1={sy(y)} y2={sy(y)} stroke={stroke} strokeWidth={1} strokeDasharray="4 4" />
        <text x={4} y={sy(y) - 4} fontSize={10} fill={stroke}>
          {label}
        </text>
      </g>
    )
    return (
      <>
        {line(prediction.support_level, cSupport, 'Support')}
        {line(prediction.resistance_level, cResistance, 'Résistance')}
      </>
    )
  }

  return (
    <div className="h-72">
      <ResponsiveLine
        data={series}
        theme={theme}
        margin={{ top: 12, right: 16, bottom: 28, left: 72 }}
        xScale={{ type: 'point' }}
        yScale={{ type: 'linear', min: yMin, max: yMax, stacked: false }}
        curve="monotoneX"
        enablePoints={false}
        enableGridX={false}
        axisBottom={{ tickSize: 0, tickPadding: 8, tickValues: tickValues(points) }}
        axisLeft={{ tickSize: 0, tickPadding: 6, format: (v) => formatPrice(v as number) }}
        layers={['grid', 'axes', BandLayer, RefLinesLayer, LinesLayer, 'slices']}
        enableSlices="x"
        sliceTooltip={({ slice }) => (
          <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
            <p className="mb-1.5 text-xs text-muted-foreground">{slice.points[0]?.data.x as string}</p>
            {slice.points.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-4">
                <span className="text-xs text-muted-foreground">
                  {SERIES_LABELS[p.seriesId as string] ?? p.seriesId}
                </span>
                <span className="font-mono text-sm tabular-nums">
                  {formatCurrency(p.data.y as number)}
                </span>
              </div>
            ))}
          </div>
        )}
        animate
        motionConfig="gentle"
      />
    </div>
  )
}
