import type { LucideIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { useNavigate } from 'react-router'
import { Crosshair, PiggyBank, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { kpiVariants } from '../motion'

const dcaHint = (dca: number | null) =>
  dca ? `Projeter tes dépôts de ${formatCurrency(dca, 'EUR', { maximumFractionDigits: 0 })}/mois` : 'Projeter tes dépôts mensuels'

const shortcuts = (dca: number | null): Array<{ to: string; icon: LucideIcon; tone: string; title: string; hint: string }> => [
  { to: '/crowdfunding/audit-lab', icon: ShieldCheck, tone: 'text-accent', title: 'Nouvel audit', hint: 'Analyser un projet crowdfunding' },
  { to: '/intelligence?tab=market', icon: Crosshair, tone: 'text-muted-foreground', title: 'Signaux Alpha', hint: 'Top opportunités crypto' },
  { to: '/goals?tab=simulations', icon: PiggyBank, tone: 'text-muted-foreground', title: 'Simuler DCA', hint: dcaHint(dca) },
]

export default function ShortcutsCard({ dca }: { dca: number | null }) {
  const navigate = useNavigate()
  return (
    <motion.div variants={kpiVariants}>
      <Card elevation="raised">
        <CardHeader>
          <CardTitle>Raccourcis</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {shortcuts(dca).map(({ to, icon: Icon, tone, title, hint }) => (
            <motion.div key={to} whileTap={{ scale: 0.98 }}>
              <Button
                variant="outline"
                className="w-full justify-start gap-3 h-12 border-border/50 hover:border-border"
                onClick={() => navigate(to)}
              >
                <Icon className={`h-5 w-5 ${tone}`} strokeWidth={1.5} />
                <div className="text-left">
                  <p className="font-medium text-sm">{title}</p>
                  <p className="text-xs text-muted-foreground">{hint}</p>
                </div>
              </Button>
            </motion.div>
          ))}
        </CardContent>
      </Card>
    </motion.div>
  )
}
