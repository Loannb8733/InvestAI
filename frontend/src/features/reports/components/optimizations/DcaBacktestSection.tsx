import { useState } from 'react'
import { AlertTriangle, Calendar, Loader2, Play } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import SharedEmptyState from '@/components/ui/empty-state'
import { useDcaBacktest, type DcaAssetType } from '../../queries'
import type { DcaPoint } from '../../types'
import DcaChart from './DcaChart'
import DcaResults from './DcaResults'

export default function DcaBacktestSection() {
  const [symbol, setSymbol] = useState('BTC')
  const [assetType, setAssetType] = useState<DcaAssetType>('crypto')
  const [amount, setAmount] = useState(100)
  const [startYear, setStartYear] = useState(2021)
  const [started, setStarted] = useState(false)

  const { data, isLoading, refetch } = useDcaBacktest(symbol, assetType, amount, startYear, started)

  const handleRun = () => {
    if (started) {
      refetch()
    } else {
      setStarted(true)
    }
  }

  const chartData: DcaPoint[] =
    data?.monthly_history?.map((m) => ({
      month: m.month,
      invested: m.invested,
      value: m.value,
    })) || []

  return (
    <div className="space-y-4">
      <Card elevation="raised">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Configuration du backtest DCA
          </CardTitle>
          <CardDescription>
            Simulez un investissement mensuel automatique sur un actif
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-5">
            <div>
              <Label>Symbole</Label>
              <Input value={symbol} onChange={(e) => { setSymbol(e.target.value.toUpperCase()); setStarted(false) }} placeholder="BTC" />
            </div>
            <div>
              <Label>Type</Label>
              <Select value={assetType} onValueChange={(v) => { setAssetType(v as DcaAssetType); setStarted(false) }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="crypto">Crypto</SelectItem>
                  <SelectItem value="stock">Action</SelectItem>
                  <SelectItem value="etf">ETF</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Montant/mois (EUR)</Label>
              <Input type="number" value={amount} onChange={(e) => { setAmount(+e.target.value); setStarted(false) }} min={1} />
            </div>
            <div>
              <Label>Depuis</Label>
              <Input type="number" value={startYear} onChange={(e) => { setStartYear(+e.target.value); setStarted(false) }} min={2010} max={new Date().getFullYear()} />
            </div>
            <div className="flex items-end">
              <Button onClick={handleRun} disabled={isLoading} className="w-full">
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4 mr-1" />}
                Lancer
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {data && !data.error && (
        <>
          <DcaResults data={data} />
          {chartData.length > 0 && <DcaChart chartData={chartData} />}
        </>
      )}

      {data?.error && (
        <SharedEmptyState variant="error" icon={AlertTriangle} title={data.error} />
      )}
    </div>
  )
}
