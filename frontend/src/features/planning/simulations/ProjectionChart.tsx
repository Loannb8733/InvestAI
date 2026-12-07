import { ResponsiveLine, type CommonCustomLayerProps, type LineSeries } from '@nivo/line'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { ProjectionResult } from '../types'

interface Props {
  result: ProjectionResult
  formatCurrency: (v: number) => string
}

export default function ProjectionChart({ result, formatCurrency }: Props) {
  const { theme, color } = useNivoTheme()
  const cNominal = color('--chart-5')
  const cReal = color('--chart-3')
  const cContrib = color('--chart-2')
  const projData = result.projections
  const series: LineSeries[] = [
    { id: 'nominal_value', data: projData.map((d) => ({ x: String(d.year), y: d.nominal_value })) },
    { id: 'real_value', data: projData.map((d) => ({ x: String(d.year), y: d.real_value })) },
  ]
  const seriesColors: Record<string, string> = { nominal_value: cNominal, real_value: cReal }
  const ContribLineLayer = ({ xScale, yScale }: CommonCustomLayerProps<LineSeries>) => {
    const sx = xScale as (v: string) => number
    const sy = yScale as (v: number) => number
    const path = projData.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(String(d.year))},${sy(d.contributions)}`).join(' ')
    return <path d={path} fill="none" stroke={cContrib} strokeWidth={2} strokeDasharray="5 5" />
  }

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Évolution du portefeuille</CardTitle>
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
            colors={(s) => seriesColors[s.id as string]}
            lineWidth={2}
            enablePoints={false}
            enableGridX={false}
            enableArea
            areaOpacity={0.3}
            defs={[
              {
                id: 'proj-nominal',
                type: 'linearGradient',
                colors: [
                  { offset: 0, color: cNominal, opacity: 0.3 },
                  { offset: 100, color: cNominal, opacity: 0 },
                ],
              },
              {
                id: 'proj-real',
                type: 'linearGradient',
                colors: [
                  { offset: 0, color: cReal, opacity: 0.3 },
                  { offset: 100, color: cReal, opacity: 0 },
                ],
              },
            ]}
            fill={[
              { match: { id: 'nominal_value' }, id: 'proj-nominal' },
              { match: { id: 'real_value' }, id: 'proj-real' },
            ]}
            axisBottom={{ tickSize: 0, tickPadding: 8 }}
            axisLeft={{ tickSize: 0, tickPadding: 6, format: (v) => `${((v as number) / 1000).toFixed(0)}k` }}
            layers={['grid', 'axes', 'areas', ContribLineLayer, 'lines', 'slices']}
            enableSlices="x"
            sliceTooltip={({ slice }) => {
              const year = slice.points[0]?.data.x as string
              const point = projData.find((d) => String(d.year) === year)
              if (!point) return null
              const rows = [
                { label: 'Valeur nominale', value: point.nominal_value, color: cNominal },
                { label: 'Valeur réelle', value: point.real_value, color: cReal },
                { label: 'Contributions', value: point.contributions, color: cContrib },
              ]
              return (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                  <p className="mb-1.5 text-xs text-muted-foreground">Année {year}</p>
                  {rows.map((r) => (
                    <div key={r.label} className="flex items-center justify-between gap-4">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: r.color }} />
                        <span className="text-xs text-muted-foreground">{r.label}</span>
                      </span>
                      <span className="font-mono text-sm tabular-nums">{formatCurrency(r.value)}</span>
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
                itemWidth: 110,
                itemHeight: 18,
                symbolSize: 10,
                symbolShape: 'circle',
                itemTextColor: color('--muted-foreground'),
                data: [
                  { id: 'nominal_value', label: 'Valeur nominale', color: cNominal },
                  { id: 'real_value', label: 'Valeur réelle', color: cReal },
                  { id: 'contributions', label: 'Contributions', color: cContrib },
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
