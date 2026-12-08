import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Receipt, Scissors, Coins, TrendingUp } from 'lucide-react'
import { useReportsAddress, type OptimizationSection } from '../../useReportsAddress'
import FeesSection from './FeesSection'
import TaxLossSection from './TaxLossSection'
import PassiveIncomeSection from './PassiveIncomeSection'
import DcaBacktestSection from './DcaBacktestSection'

const SUB_TABS: { id: OptimizationSection; label: string; icon: ReactNode }[] = [
  { id: 'frais', label: 'Frais', icon: <Receipt className="h-4 w-4" /> },
  { id: 'moins-values', label: 'Moins-values', icon: <Scissors className="h-4 w-4" /> },
  { id: 'revenus', label: 'Revenus passifs', icon: <Coins className="h-4 w-4" /> },
  { id: 'backtest', label: 'Backtest DCA', icon: <TrendingUp className="h-4 w-4" /> },
]

export default function OptimizationsTab() {
  const { section, openSection } = useReportsAddress()

  return (
    <div className="space-y-6">
      <div className="flex gap-2 flex-wrap">
        {SUB_TABS.map((t) => (
          <Button
            key={t.id}
            variant={section === t.id ? 'default' : 'outline'}
            size="sm"
            aria-pressed={section === t.id}
            onClick={() => openSection(t.id)}
          >
            {t.icon}
            <span className="ml-1.5">{t.label}</span>
          </Button>
        ))}
      </div>

      {section === 'frais' && <FeesSection />}
      {section === 'moins-values' && <TaxLossSection />}
      {section === 'revenus' && <PassiveIncomeSection />}
      {section === 'backtest' && <DcaBacktestSection />}
    </div>
  )
}
