import { useState } from 'react'
import { Scale } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { MASK } from '../labels'
import { useTaxSummary } from '../queries'
import type { PnLBreakdown } from '../types'
import MetricTooltip from './MetricTooltip'
import TaxEstimate from './TaxEstimate'

interface DashboardPnlCardProps {
  pnlBreakdown: PnLBreakdown
  periodLabel?: string
  privacyMode?: boolean
  totalDividendIncome?: number
  totalReturn?: number
}

function Toggle({ options, value, onChange }: { options: Array<[string, string]>; value: string; onChange: (value: string) => void }) {
  return (
    <div className="inline-flex rounded-md border border-border text-xs">
      {options.map(([key, label], index) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          className={`px-2.5 py-1 transition-colors ${index === 0 ? 'rounded-l-md' : 'rounded-r-md'} ${value === key ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
          onClick={() => onChange(key)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

function Signed({ value, format }: { value: number; format: (value: number) => string }) {
  return <p className={`text-lg font-bold ${value >= 0 ? 'text-gain' : 'text-loss'}`}>{value >= 0 ? '▲' : '▼'} {format(value)}</p>
}

export default function DashboardPnlCard({ pnlBreakdown, periodLabel, privacyMode, totalDividendIncome = 0, totalReturn }: DashboardPnlCardProps) {
  const [returnMode, setReturnMode] = useState('price')
  const pc = (val: number) => (privacyMode ? MASK : formatCurrency(val))
  const hasDividends = totalDividendIncome > 0
  const fiscalYear = new Date().getFullYear()
  const { data: taxSummary, isError: taxFailed } = useTaxSummary(fiscalYear)
  const total = returnMode === 'total' && totalReturn != null

  return (
    <Card elevation="raised">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2"><Scale className="h-4 w-4" />Répartition des Plus/Moins-values <span className="text-xs font-normal text-muted-foreground">({periodLabel ?? 'Depuis le début'})</span></CardTitle>
        <CardDescription>Distinction entre gains réalisés et latents (fiscalité)</CardDescription>
      </CardHeader>
      <CardContent>
        {hasDividends && (
          <div className="flex items-center gap-2 mb-4">
            <span className="text-xs text-muted-foreground">Rendement :</span>
            <Toggle options={[['price', 'Rendement prix'], ['total', 'Rendement total']]} value={returnMode} onChange={setReturnMode} />
          </div>
        )}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <MetricTooltip content="Profits/pertes sur les positions actuellement détenues. Non imposable tant que non vendu."><p className="text-xs text-muted-foreground">P&L Latent</p></MetricTooltip>
            <Signed value={pnlBreakdown.unrealized_pnl} format={pc} />
          </div>
          <div>
            <MetricTooltip content="Profits/pertes sur les actifs vendus. Soumis à imposition."><p className="text-xs text-muted-foreground">P&L Réalisé</p></MetricTooltip>
            <Signed value={pnlBreakdown.realized_pnl} format={pc} />
          </div>
          <div>
            <MetricTooltip content="Total des frais de transaction payés."><p className="text-xs text-muted-foreground">Total Frais</p></MetricTooltip>
            <p className="text-lg font-bold text-warning">-{pc(pnlBreakdown.total_fees)}</p>
          </div>
          <div>
            <MetricTooltip content={total ? 'P&L Net + dividendes et récompenses.' : 'Latent + Réalisé − Frais.'}>
              <p className="text-xs text-muted-foreground">{total ? 'Rendement total' : 'P&L Net'}</p>
            </MetricTooltip>
            <Signed value={total ? totalReturn : pnlBreakdown.net_pnl} format={pc} />
          </div>
        </div>
        {returnMode === 'total' && hasDividends && (
          <div className="mt-3 pt-3 border-t border-border/50 grid grid-cols-2 md:grid-cols-3 gap-4">
            <div>
              <MetricTooltip content="Revenus de dividendes et récompenses de staking cumulés."><p className="text-xs text-muted-foreground">Dividendes & Récompenses</p></MetricTooltip>
              <p className="text-lg font-bold text-gain">+{pc(totalDividendIncome)}</p>
            </div>
            <div>
              <MetricTooltip content="Plus-value hors dividendes (variation du prix des actifs)."><p className="text-xs text-muted-foreground">Rendement prix</p></MetricTooltip>
              <Signed value={pnlBreakdown.net_pnl} format={pc} />
            </div>
          </div>
        )}
        {taxFailed && (
          <p role="status" className="mt-4 pt-3 border-t border-border/50 text-xs text-muted-foreground">
            Synthèse fiscale indisponible pour le moment : impôt non estimé.
          </p>
        )}
        {taxSummary && (pnlBreakdown.realized_pnl > 0 || taxSummary.nb_cessions > 0) && (
          <TaxEstimate summary={taxSummary} netPnl={pnlBreakdown.net_pnl} format={pc} />
        )}
      </CardContent>
    </Card>
  )
}
