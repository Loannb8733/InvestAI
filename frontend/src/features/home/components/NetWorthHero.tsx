import { AnimatePresence, motion } from 'motion/react'
import { useNavigate } from 'react-router'
import { ArrowDownRight, ArrowUpRight } from 'lucide-react'
import AnimatedNumber from '@/components/ui/animated-number'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatPercent } from '@/lib/utils'
import type { Change } from '../types'

interface NetWorthHeroProps {
  netWorth: number
  change: Change
  narrative: string
  period: number
  cfValue: number
  hasHoldings: boolean
}

function ChangeBadge({ change }: { change: Change }) {
  const isPositive = change.amount >= 0
  return (
    <Badge
      variant="outline"
      className={isPositive ? 'text-gain border-gain/30 bg-gain/10' : 'text-loss border-loss/30 bg-loss/10'}
    >
      {isPositive ? <ArrowUpRight className="h-3 w-3 mr-1" /> : <ArrowDownRight className="h-3 w-3 mr-1" />}
      <span className="tabular">{formatPercent(change.percent)}</span>
      <span className="ml-1 opacity-60">({formatCurrency(change.amount)})</span>
    </Badge>
  )
}

function StartInvite() {
  const navigate = useNavigate()
  return (
    <div className="mt-4 space-y-3">
      <p className="max-w-prose text-sm leading-relaxed text-muted-foreground">Ajoute ton premier actif pour suivre ton patrimoine ici.</p>
      <Button size="sm" onClick={() => navigate('/portfolio')}>Ajouter un actif</Button>
    </div>
  )
}

export default function NetWorthHero({ netWorth, change, narrative, period, cfValue, hasHoldings }: NetWorthHeroProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', duration: 0.6, bounce: 0.1 }}
      className="relative overflow-hidden rounded-lg border border-border bg-card p-6 md:p-8 elev-2"
    >
      <div className="relative flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground tracking-widest uppercase mb-3">
            Patrimoine total
          </p>
          <AnimatedNumber
            value={netWorth}
            formatter={formatCurrency}
            className="block font-serif font-medium tabular-nums text-5xl md:text-6xl tracking-tight leading-none text-foreground"
          />
          {hasHoldings ? (
          <>
          <AnimatePresence mode="wait">
            <motion.div
              key={period}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 8 }}
              transition={{ duration: 0.2 }}
              className="mt-4"
            >
              <ChangeBadge change={change} />
            </motion.div>
          </AnimatePresence>
          {narrative && (
            <p className="mt-4 max-w-prose text-sm leading-relaxed text-muted-foreground">
              {narrative}
            </p>
          )}
          </>
          ) : (
            <StartInvite />
          )}
        </div>
        {cfValue > 0 && (
          <div className="text-right text-sm text-muted-foreground shrink-0">
            <p className="text-xs uppercase tracking-widest mb-1 opacity-50">dont crowdfunding</p>
            <p className="tabular font-medium text-foreground">{formatCurrency(cfValue)}</p>
          </div>
        )}
      </div>
    </motion.div>
  )
}
