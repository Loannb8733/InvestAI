import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import StatCard from '@/components/ui/stat-card'
import SpotlightGroup from '@/components/ui/spotlight-group'
import type { DcaBacktest } from '../../types'
import { money, signedPercent } from './format'

export default function DcaResults({ data }: { data: DcaBacktest }) {
  return (
    <SpotlightGroup className="grid gap-4 grid-cols-2 sm:grid-cols-4">
      <StatCard
        className="spot-card"
        label="Total investi"
        value={data.total_invested}
        format={money}
        hint={<>{data.nb_months} mois</>}
      />
      <Card elevation="raised" className="spot-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Valeur actuelle</CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-xl font-bold ${data.gain_loss >= 0 ? 'text-gain' : 'text-loss'}`}>
            {money(data.current_value)}
          </div>
        </CardContent>
      </Card>
      <Card elevation="raised" className="spot-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Plus-value</CardTitle>
        </CardHeader>
        <CardContent>
          <div className={`text-xl font-bold ${data.gain_loss >= 0 ? 'text-gain' : 'text-loss'}`}>
            {data.gain_loss >= 0 ? '+' : ''}{money(data.gain_loss)}
          </div>
          <p className="text-xs text-muted-foreground">{signedPercent(Number(data.gain_loss_pct))}</p>
        </CardContent>
      </Card>
      <StatCard
        className="spot-card"
        label="Prix moyen"
        value={data.avg_buy_price}
        format={money}
        hint={<>contre {money(data.current_price)} aujourd’hui</>}
      />
    </SpotlightGroup>
  )
}
