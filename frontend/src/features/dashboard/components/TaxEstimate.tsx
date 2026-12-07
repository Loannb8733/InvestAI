import { useState } from 'react'
import { Link } from 'react-router'
import { AlertTriangle } from 'lucide-react'
import { useInvestorProfile } from '@/features/identity/hooks'
import { formatCurrency } from '@/lib/utils'
import { pct } from '../labels'
import type { TaxSummary } from '../types'
import MetricTooltip from './MetricTooltip'

interface TaxEstimateProps {
  summary: TaxSummary
  netPnl: number
  format: (value: number) => string
}

export default function TaxEstimate({ summary, netPnl, format }: TaxEstimateProps) {
  const [mode, setMode] = useState<'pfu' | 'progressive'>('pfu')
  const { data: investorProfile } = useInvestorProfile(10 * 60_000)
  const tmiRate = investorProfile?.tmi_rate ?? null
  const year = summary.year
  const base = Math.max(0, summary.net_plus_value)
  const ps = pct(summary.pfu_ps_rate * 100)
  const tmi = tmiRate != null ? pct(tmiRate * 100, 0) : null
  const tax =
    mode === 'pfu'
      ? Math.max(0, summary.pfu_total)
      : tmiRate != null
        ? base * (summary.pfu_ps_rate + tmiRate)
        : Math.max(0, summary.pfu_ps)
  const netAfterTax = netPnl - tax
  const label = mode === 'pfu' ? `PFU ${year} (base 2086)` : tmi != null ? `Barème : PS ${ps} + IR ${tmi} (${year})` : `PS ${ps} ${year} (plancher barème)`
  const explanation =
    mode === 'pfu'
      ? `Prélèvement forfaitaire unique de ${pct(summary.pfu_rate * 100)} : IR ${pct(summary.pfu_ir_rate * 100)} + PS ${ps}. Base 2086 ${year} : PV nette de ${formatCurrency(summary.net_plus_value)} sur ${summary.nb_cessions} cession(s) crypto→fiat.`
      : tmiRate != null
        ? `Barème progressif avec votre TMI : PS ${ps} (${formatCurrency(base * summary.pfu_ps_rate)}) + IR ${tmi} (${formatCurrency(base * tmiRate)}) sur une base imposable de ${formatCurrency(base)}. TMI configurable dans les Réglages.`
        : `Barème progressif : les prélèvements sociaux (${ps}) restent dus dans tous les cas ; l'impôt sur le revenu s'ajoute selon votre tranche marginale d'imposition.`

  return (
    <div className="mt-4 pt-3 border-t border-border/50">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-xs text-muted-foreground">Régime fiscal :</span>
        <div className="inline-flex rounded-md border border-border text-xs">
          <button
            type="button"
            className={`px-2.5 py-1 rounded-l-md transition-colors ${mode === 'pfu' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
            onClick={() => setMode('pfu')}
          >
            {`PFU (${pct(summary.pfu_rate * 100)})`}
          </button>
          <button
            type="button"
            className={`px-2.5 py-1 rounded-r-md transition-colors ${mode === 'progressive' ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'}`}
            onClick={() => setMode('progressive')}
          >
            Barème progressif
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        <div>
          <MetricTooltip content={explanation}>
            <p className="text-xs text-muted-foreground">{label}</p>
          </MetricTooltip>
          <p className="text-lg font-bold text-warning">{tax > 0 ? `-${format(tax)}` : format(0)}</p>
          {mode === 'progressive' && tmiRate == null && (
            <p className="text-[10px] text-muted-foreground">
              + IR selon votre TMI —{' '}
              <Link to="/settings" className="underline hover:text-foreground">
                Configurer votre TMI dans les Réglages
              </Link>
            </p>
          )}
          {base === 0 && <p className="text-[10px] text-muted-foreground">Aucune PV nette imposable en {year}</p>}
        </div>
        <div>
          <MetricTooltip content="P&L Net après déduction de l'impôt estimé sur les gains réalisés."><p className="text-xs text-muted-foreground">Net après impôts</p></MetricTooltip>
          <p className={`text-lg font-bold ${netAfterTax >= 0 ? 'text-gain' : 'text-loss'}`}>{netAfterTax >= 0 ? '▲' : '▼'} {format(netAfterTax)}</p>
        </div>
      </div>
      <div className="mt-3 flex items-start gap-2 rounded-md bg-warning/10 border border-warning/20 px-3 py-2">
        <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
        <p className="text-[11px] text-warning dark:text-warning leading-tight">
          {`Base : formulaire 2086 ${year} (cessions crypto→fiat, méthode d'acquisition globale, moins-values de l'année déduites). Hors report des moins-values antérieures et cas particuliers.`}{' '}
          Ne constitue pas un conseil fiscal.
        </p>
      </div>
    </div>
  )
}
