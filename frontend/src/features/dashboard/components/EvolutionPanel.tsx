import { useNavigate } from 'react-router'
import { ChevronRight } from 'lucide-react'
import { AssetIconCompact } from '@/components/ui/asset-icon'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { MIN_DISPLAY_VALUE } from '@/lib/constants'
import { formatPercent, formatQuantity } from '@/lib/utils'
import { chartPeriodLabel, pct, type Money } from '../labels'
import type { AssetAllocation, BenchmarkSeries, HistoricalPoint } from '../types'
import DashboardBenchmarkChart from './DashboardBenchmarkChart'
import PerformanceChart from './PerformanceChart'

interface EvolutionPanelProps {
  history: HistoricalPoint[]
  assets: AssetAllocation[]
  period: number
  periodLabel: string
  positive: boolean
  benchmarks: BenchmarkSeries[] | undefined
  showBenchmarks: boolean
  onToggleBenchmarks: () => void
  money: Money
  privacyMode: boolean
}

function AssetRows({ assets, money, privacyMode }: { assets: AssetAllocation[]; money: Money; privacyMode: boolean }) {
  return (
    <div className="space-y-3">
      {assets.filter((a) => a.value >= MIN_DISPLAY_VALUE).slice(0, 6).map((asset, i) => (
        <div key={`${asset.symbol}-${i}`} className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AssetIconCompact symbol={asset.symbol} name={asset.name ?? undefined} assetType={asset.asset_type} size={32} />
            <div>
              <div className="flex items-center gap-1.5">
                <p className="font-medium text-sm">{asset.symbol}</p>
              </div>
              <p className="text-xs text-muted-foreground">{money(asset.value)}{!privacyMode && asset.staked_quantity != null && asset.staked_quantity > 0 && <span className="ml-1 text-accent">{`(dont ${formatQuantity(asset.staked_quantity)} en staking)`}</span>}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-medium text-sm">{pct(asset.percentage)}</p>
            <p className={`text-xs ${asset.gain_loss_percent >= 0 ? 'text-gain' : 'text-loss'}`}>{asset.gain_loss_percent >= 0 ? '▲ +' : '▼ -'}{formatPercent(Math.abs(asset.gain_loss_percent))}</p>
          </div>
        </div>
      ))}
      {assets.length > 6 && (<p className="text-xs text-muted-foreground text-center pt-2">+{assets.length - 6} autres actifs</p>)}
    </div>
  )
}

export default function EvolutionPanel({
  history,
  assets,
  period,
  periodLabel,
  positive,
  benchmarks,
  showBenchmarks,
  onToggleBenchmarks,
  money,
  privacyMode,
}: EvolutionPanelProps) {
  const navigate = useNavigate()
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card elevation="raised">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              Évolution du patrimoine ({chartPeriodLabel(period)})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <PerformanceChart data={history} period={period} color={positive ? 'oklch(var(--chart-3))' : 'oklch(var(--chart-4))'} />
            <Button variant="ghost" size="sm" className="mt-2 text-xs" onClick={onToggleBenchmarks}>
              {showBenchmarks ? 'Masquer' : 'Comparer aux benchmarks'}
            </Button>
          </CardContent>
        </Card>
        <Card elevation="raised">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Répartition par actif <span className="text-xs font-normal text-muted-foreground">({periodLabel})</span></CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/intelligence?tab=analytics')}>Voir plus<ChevronRight className="h-4 w-4 ml-1" /></Button>
          </CardHeader>
          <CardContent>
            {assets.length > 0 ? <AssetRows assets={assets} money={money} privacyMode={privacyMode} /> : (<p className="text-muted-foreground text-center py-8">Aucun actif</p>)}
          </CardContent>
        </Card>
      </div>
      {showBenchmarks && benchmarks && benchmarks.length > 0 && (
        <DashboardBenchmarkChart benchmarks={benchmarks} />
      )}
    </div>
  )
}
