import { useId } from 'react'
import { Calendar, Loader2, Play } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { currencySymbol } from '@/lib/utils'
import type { DcaAssetType } from '../../queries'
import { INSIGHTS_CURRENCY } from './format'

export interface DcaFields {
  symbol: string
  assetType: DcaAssetType
  amount: string
  startYear: string
}

interface Props {
  fields: DcaFields
  onChange: (patch: Partial<DcaFields>) => void
  years: { first: number; last: number }
  problem: string | null
  running: boolean
  onRun: () => void
}

export default function DcaForm({ fields, onChange, years, problem, running, onRun }: Props) {
  const id = useId()
  return (
    <Card elevation="raised">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Configuration du backtest DCA
        </CardTitle>
        <CardDescription>
          Simule un investissement mensuel automatique sur un actif, sur les 5 dernières années au plus.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid gap-4 sm:grid-cols-5">
          <div>
            <Label htmlFor={`${id}-symbol`}>Symbole</Label>
            <Input id={`${id}-symbol`} value={fields.symbol} onChange={(e) => onChange({ symbol: e.target.value.toUpperCase() })} placeholder="BTC" />
          </div>
          <div>
            <Label htmlFor={`${id}-type`}>Type</Label>
            <Select value={fields.assetType} onValueChange={(v) => onChange({ assetType: v as DcaAssetType })}>
              <SelectTrigger id={`${id}-type`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="crypto">Crypto</SelectItem>
                <SelectItem value="stock">Action</SelectItem>
                <SelectItem value="etf">ETF</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor={`${id}-amount`}>{`Montant par mois (${currencySymbol(INSIGHTS_CURRENCY)})`}</Label>
            <Input id={`${id}-amount`} type="number" value={fields.amount} onChange={(e) => onChange({ amount: e.target.value })} min={1} />
          </div>
          <div>
            <Label htmlFor={`${id}-year`}>Depuis</Label>
            <Input id={`${id}-year`} type="number" value={fields.startYear} onChange={(e) => onChange({ startYear: e.target.value })} min={years.first} max={years.last} />
          </div>
          <div className="flex items-end">
            <Button onClick={onRun} disabled={running || problem !== null} className="w-full">
              {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 mr-1" />}
              Lancer
            </Button>
          </div>
        </div>
        {problem && <p className="text-sm text-loss">{problem}</p>}
      </CardContent>
    </Card>
  )
}
