import { motion } from 'motion/react'
import { Button } from '@/components/ui/button'
import { PERIOD_OPTIONS } from '../labels'

export default function HomeHeader({ period, onPeriod }: { period: number; onPeriod: (days: number) => void }) {
  return (
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div>
        <h1 className="font-serif text-3xl font-medium tracking-tight">Patrimoine global</h1>
        <p className="text-muted-foreground text-sm mt-1">
          Où en est ton histoire patrimoniale aujourd'hui.
        </p>
      </div>
      <motion.div className="flex gap-1 bg-muted rounded-lg p-1">
        {PERIOD_OPTIONS.map((opt) => (
          <motion.div key={opt.value} whileTap={{ scale: 0.95 }}>
            <Button
              variant={period === opt.value ? 'default' : 'ghost'}
              size="sm"
              className="h-7 px-3 text-xs"
              onClick={() => onPeriod(opt.value)}
            >
              {opt.label}
            </Button>
          </motion.div>
        ))}
      </motion.div>
    </div>
  )
}
