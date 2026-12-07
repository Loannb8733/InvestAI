import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Banknote, BarChart3, TrendingDown, TrendingUp, Wallet } from 'lucide-react'
import AnimatedNumber from '@/components/ui/animated-number'
import SpotlightGroup from '@/components/ui/spotlight-group'
import { formatCurrency, formatPercent } from '@/lib/utils'
import { kpiVariants, staggerContainer } from '../motion'

interface KpiRowProps {
  totalInvested: number
  pnl: number
  cryptoCagr: number | null
  cfValue: number
  cfContractualRate: number | null
  liquidity: number
}

function Kpi({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <motion.div variants={kpiVariants}>
      <div className="spot-card elev-1 rounded-lg border border-border bg-card p-4 hover:bg-muted/40 transition-colors cursor-default">
        <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2">
          {icon}
          <span className="uppercase tracking-wide">{label}</span>
        </div>
        {children}
      </div>
    </motion.div>
  )
}

function PocketReturns({ cryptoCagr, cfValue, cfContractualRate }: Pick<KpiRowProps, 'cryptoCagr' | 'cfValue' | 'cfContractualRate'>) {
  return (
    <>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs text-muted-foreground">Crypto (réalisé)</span>
        {cryptoCagr !== null ? (
          <AnimatedNumber
            value={cryptoCagr}
            formatter={formatPercent}
            className={`text-sm font-semibold tabular ${cryptoCagr >= 0 ? 'text-gain' : 'text-loss'}`}
          />
        ) : (
          <span className="text-sm text-muted-foreground" title="CAGR indisponible (moins de 180 jours d'historique)">—</span>
        )}
      </div>
      {cfValue > 0 && (
        <div className="flex items-baseline justify-between gap-2 mt-1">
          <span className="text-xs text-muted-foreground">Crowdfunding (contractuel)</span>
          {cfContractualRate !== null ? (
            <span className="text-sm font-semibold tabular text-foreground">{formatPercent(cfContractualRate)}</span>
          ) : (
            <span className="text-sm text-muted-foreground">—</span>
          )}
        </div>
      )}
    </>
  )
}

export default function KpiRow({ totalInvested, pnl, cryptoCagr, cfValue, cfContractualRate, liquidity }: KpiRowProps) {
  return (
    <SpotlightGroup>
      <motion.div className="grid gap-3 grid-cols-2 lg:grid-cols-4" variants={staggerContainer} initial="hidden" animate="visible">
        <Kpi icon={<Wallet className="h-3.5 w-3.5" />} label="Total investi">
          <AnimatedNumber value={totalInvested} formatter={formatCurrency} className="text-xl font-semibold tabular tracking-tight" />
        </Kpi>
        <Kpi
          icon={pnl >= 0 ? <TrendingUp className="h-3.5 w-3.5 text-gain" /> : <TrendingDown className="h-3.5 w-3.5 text-loss" />}
          label="Résultat net"
        >
          <AnimatedNumber
            value={pnl}
            formatter={formatCurrency}
            className={`text-xl font-semibold tabular tracking-tight ${pnl >= 0 ? 'text-gain' : 'text-loss'}`}
          />
        </Kpi>
        <Kpi icon={<BarChart3 className="h-3.5 w-3.5" />} label="Rendements par poche">
          <PocketReturns cryptoCagr={cryptoCagr} cfValue={cfValue} cfContractualRate={cfContractualRate} />
        </Kpi>
        <Kpi icon={<Banknote className="h-3.5 w-3.5" />} label="Liquidités">
          <AnimatedNumber value={liquidity} formatter={formatCurrency} className="text-xl font-semibold tabular tracking-tight" />
        </Kpi>
      </motion.div>
    </SpotlightGroup>
  )
}
