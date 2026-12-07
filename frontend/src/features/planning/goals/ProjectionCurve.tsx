import { useId, useMemo } from 'react'
import { ResponsiveLine, type LineSeries, type CommonCustomLayerProps } from '@nivo/line'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { formatCurrency } from '@/lib/utils'
import type { GoalProjection } from '../types'

type ProjectionPoint = GoalProjection['curve'][number]

const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 })

function resolveColor(input: string, colorFn: (name: string) => string): string {
  const m = input.match(/var\((--[\w-]+)\)/)
  return m ? colorFn(m[1]) : input
}

export function ProjectionCurve({ curve, color, currency }: { curve: ProjectionPoint[]; color: string; currency: string }) {
  const uid = useId().replace(/:/g, '')
  const { theme, color: tokenColor } = useNivoTheme()
  const lineColor = resolveColor(color, tokenColor)
  const targetColor = tokenColor('--muted-foreground')

  const series = useMemo<LineSeries[]>(
    () => [
      { id: 'projected_p50', data: curve.map((d) => ({ x: d.date_label, y: d.projected_p50 })) },
      { id: 'target_line', data: curve.map((d) => ({ x: d.date_label, y: d.target_line })) },
    ],
    [curve]
  )

  const tickValues = useMemo(() => {
    const target = Math.min(6, curve.length)
    const step = Math.max(1, Math.floor(curve.length / target))
    return curve.filter((_, i) => i % step === 0).map((d) => d.date_label)
  }, [curve])

  const ConfidenceBand = ({ xScale, yScale }: CommonCustomLayerProps<LineSeries>) => {
    const x = (i: number) => xScale(curve[i].date_label as never) as number
    const top = curve.map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${yScale(d.projected_p75 as never)}`)
    const bottom = curve
      .map((d, i) => `L${x(i)},${yScale(d.projected_p25 as never)}`)
      .reverse()
    return <path d={`${top.join(' ')} ${bottom.join(' ')} Z`} fill={lineColor} fillOpacity={0.12} stroke="none" />
  }

  return (
    <div className="h-[220px]">
      <ResponsiveLine
        data={series}
        theme={theme}
        margin={{ top: 8, right: 12, bottom: 28, left: 48 }}
        xScale={{ type: 'point' }}
        yScale={{ type: 'linear', min: 'auto', max: 'auto', stacked: false }}
        curve="monotoneX"
        colors={(s) => (s.id === 'target_line' ? targetColor : lineColor)}
        lineWidth={2}
        enablePoints={false}
        enableGridX={false}
        enableArea
        areaOpacity={1}
        defs={[
          {
            id: `grad-${uid}`,
            type: 'linearGradient',
            colors: [
              { offset: 0, color: lineColor, opacity: 0.3 },
              { offset: 100, color: lineColor, opacity: 0.05 },
            ],
          },
          {
            id: `transparent-${uid}`,
            type: 'linearGradient',
            colors: [
              { offset: 0, color: lineColor, opacity: 0 },
              { offset: 100, color: lineColor, opacity: 0 },
            ],
          },
        ]}
        fill={[
          { match: { id: 'projected_p50' }, id: `grad-${uid}` },
          { match: { id: 'target_line' }, id: `transparent-${uid}` },
        ]}
        axisBottom={{ tickSize: 0, tickPadding: 8, tickValues }}
        axisLeft={{
          tickSize: 0,
          tickPadding: 6,
          format: (v) => compact.format(v as number),
        }}
        layers={['grid', 'markers', 'areas', ConfidenceBand, 'lines', 'slices', 'axes', 'points', 'mesh']}
        enableSlices="x"
        sliceTooltip={({ slice }) => {
          const x = slice.points[0]?.data.x as string
          const point = curve.find((d) => d.date_label === x)
          if (!point) return null
          const rows: Array<{ label: string; value: number; color: string }> = [
            { label: 'Projection médiane', value: point.projected_p50, color: lineColor },
            { label: 'Scénario favorable', value: point.projected_p75, color: lineColor },
            { label: 'Scénario défavorable', value: point.projected_p25, color: lineColor },
            { label: 'Cible', value: point.target_line, color: targetColor },
          ]
          return (
            <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
              <p className="mb-1.5 text-xs text-muted-foreground">{x}</p>
              {rows.map((r) => (
                <div key={r.label} className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: r.color }} />
                    <span className="text-xs text-muted-foreground">{r.label}</span>
                  </span>
                  <span className="font-mono text-sm tabular-nums">{formatCurrency(r.value, currency)}</span>
                </div>
              ))}
            </div>
          )
        }}
        animate
        motionConfig="gentle"
      />
    </div>
  )
}
