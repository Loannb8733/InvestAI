import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ResponsivePie } from '@nivo/pie'
import { useNivoTheme } from '@/components/charts/nivo-theme'
import type { CrowdfundingDashboard } from '../types'
import { useMoney } from '../useMoney'

const COLOR_TOKENS = ['--chart-5', '--chart-3', '--chart-1', '--chart-4', '--chart-2', '--chart-2']

export default function PlatformBreakdownCard({ dashboard: d }: { dashboard: CrowdfundingDashboard }) {
  const { theme, color } = useNivoTheme()
  const { money } = useMoney()
  const usingOutstanding = d.platform_breakdown_outstanding !== undefined
  const breakdown = d.platform_breakdown_outstanding ?? d.platform_breakdown
  const platformData = Object.entries(breakdown).map(([name, value], i) => ({
    id: name,
    label: name,
    value,
    color: color(COLOR_TOKENS[i % COLOR_TOKENS.length]),
  }))

  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle>Répartition par plateforme</CardTitle>
        <p className="text-xs text-muted-foreground">
          {usingOutstanding
            ? 'exposition au capital restant dû (projets en défaut exclus)'
            : 'montants investis (coût historique)'}
        </p>
      </CardHeader>
      <CardContent>
        {platformData.length > 0 ? (
          <div className="flex items-center gap-6">
            <div className="h-[200px] w-1/2">
              <ResponsivePie
                data={platformData}
                theme={theme}
                margin={{ top: 8, right: 8, bottom: 8, left: 8 }}
                innerRadius={0.66}
                padAngle={1.4}
                cornerRadius={3}
                colors={{ datum: 'data.color' }}
                borderWidth={2}
                borderColor={color('--background')}
                enableArcLabels={false}
                enableArcLinkLabels={false}
                activeOuterRadiusOffset={6}
                tooltip={({ datum }) => (
                  <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-md">
                    <p className="text-sm font-medium">{datum.label}</p>
                    <p className="mt-0.5 font-mono text-sm tabular-nums">
                      {money(datum.value)}
                    </p>
                  </div>
                )}
              />
            </div>
            <div className="flex-1 space-y-2">
              {platformData.map((p) => (
                <div key={p.id} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: p.color }}
                    />
                    {p.label}
                  </div>
                  <span className="font-medium">{money(p.value)}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-muted-foreground text-center py-8">Aucune donnée</p>
        )}
      </CardContent>
    </Card>
  )
}
