import { ResponsiveLine, type CommonCustomLayerProps, type LineSeries } from '@nivo/line'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatPercent } from '@/lib/utils'
import type { FIREProbResult } from '../types'

interface Props {
  result: FIREProbResult
  formatCurrency: (v: number) => string
}

const everyTenth = <T,>(data: T[], label: (d: T) => string) =>
  data.filter((_, i) => i % Math.max(Math.ceil(data.length / 10), 1) === 0).map(label)

export function FireProbabilityChart({ result }: Pick<Props, 'result'>) {
  const { theme, color } = useNivoTheme()
  const cProb = color('--chart-1')
  const probData = result.prob_by_year
  const series: LineSeries[] = [{ id: 'prob', data: probData.map((d) => ({ x: String(d.year), y: d.prob * 100 })) }]

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Probabilité d'être FIRE, année par année</CardTitle>
        <CardDescription>
          Probabilité cumulée d’avoir atteint le nombre FIRE (une fois atteint, l’état est
          acquis) — {result.n_paths.toLocaleString('fr-FR')} trajectoires simulées.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-72">
          <ResponsiveLine
            data={series}
            theme={theme}
            margin={{ top: 12, right: 16, bottom: 28, left: 44 }}
            xScale={{ type: 'point' }}
            yScale={{ type: 'linear', min: 0, max: 100 }}
            curve="monotoneX"
            colors={[cProb]}
            lineWidth={2}
            enablePoints={false}
            enableGridX={false}
            enableArea
            areaOpacity={0.25}
            axisBottom={{ tickSize: 0, tickPadding: 8, tickValues: everyTenth(probData, (d) => String(d.year)) }}
            axisLeft={{ tickSize: 0, tickPadding: 6, format: (v) => `${v}%` }}
            enableSlices="x"
            sliceTooltip={({ slice }) => {
              const year = slice.points[0]?.data.x as string
              const point = probData.find((d) => String(d.year) === year)
              if (!point) return null
              return (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                  <p className="mb-1 text-xs text-muted-foreground">En {year}</p>
                  <span className="font-mono text-sm tabular-nums">{formatPercent(point.prob * 100, 1)}</span>
                  <span className="ml-1 text-xs text-muted-foreground">de chances d'avoir atteint le FIRE</span>
                </div>
              )
            }}
            animate
            motionConfig="gentle"
          />
        </div>
      </CardContent>
    </Card>
  )
}

export function FireMedianChart({ result, formatCurrency }: Props) {
  const { theme, color } = useNivoTheme()
  const cPortfolio = color('--chart-1')
  const cFire = color('--chart-4')
  const fireData = result.median_path
  const series: LineSeries[] = [
    { id: 'portfolio_value', data: fireData.map((d) => ({ x: String(d.year), y: d.portfolio_value })) },
  ]
  const FireLineLayer = ({ xScale, yScale }: CommonCustomLayerProps<LineSeries>) => {
    const sx = xScale as (v: string) => number
    const sy = yScale as (v: number) => number
    const path = fireData.map((d, i) => `${i === 0 ? 'M' : 'L'}${sx(String(d.year))},${sy(d.fire_number)}`).join(' ')
    return <path d={path} fill="none" stroke={cFire} strokeWidth={2} strokeDasharray="5 5" />
  }

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Trajectoire médiane vs objectif FIRE</CardTitle>
        <CardDescription>
          Valeur médiane du portefeuille (50 % des trajectoires font mieux, 50 % moins bien)
          face au nombre FIRE indexé sur l'inflation.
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
            colors={[cPortfolio]}
            lineWidth={2}
            enablePoints={false}
            enableGridX={false}
            enableArea
            areaOpacity={0.3}
            axisBottom={{ tickSize: 0, tickPadding: 8, tickValues: everyTenth(fireData, (d) => String(d.year)) }}
            axisLeft={{ tickSize: 0, tickPadding: 6, format: (v) => `${((v as number) / 1000).toFixed(0)}k` }}
            layers={['grid', 'axes', 'areas', FireLineLayer, 'lines', 'slices']}
            enableSlices="x"
            sliceTooltip={({ slice }) => {
              const year = slice.points[0]?.data.x as string
              const point = fireData.find((d) => String(d.year) === year)
              if (!point) return null
              return (
                <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                  <p className="mb-1.5 text-xs text-muted-foreground">Année {year}</p>
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: cPortfolio }} />
                      <span className="text-xs text-muted-foreground">Portefeuille (médiane)</span>
                    </span>
                    <span className="font-mono text-sm tabular-nums">{formatCurrency(point.portfolio_value)}</span>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: cFire }} />
                      <span className="text-xs text-muted-foreground">Objectif FIRE</span>
                    </span>
                    <span className="font-mono text-sm tabular-nums">{formatCurrency(point.fire_number)}</span>
                  </div>
                </div>
              )
            }}
            legends={[
              {
                anchor: 'top-right',
                direction: 'row',
                translateY: -12,
                itemWidth: 140,
                itemHeight: 18,
                symbolSize: 10,
                symbolShape: 'circle',
                itemTextColor: color('--muted-foreground'),
                data: [
                  { id: 'portfolio_value', label: 'Portefeuille (médiane)', color: cPortfolio },
                  { id: 'fire_number', label: 'Objectif FIRE', color: cFire },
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
