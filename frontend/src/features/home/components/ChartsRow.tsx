import { lazy, Suspense } from 'react'
import { motion } from 'motion/react'
import AllocationChart from '@/components/charts/AllocationChart'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { kpiVariants, staggerContainer } from '../motion'
import type { AllocationSlice, HomeMetrics } from '../types'

const PortfolioAreaChart = lazy(() => import('@/components/charts/PortfolioAreaChart'))

const PLACEHOLDER = 'h-[300px] flex items-center justify-center text-muted-foreground text-sm'

interface ChartsRowProps {
  allocation: AllocationSlice[]
  history?: HomeMetrics['historical_data']
  period: number
}

export default function ChartsRow({ allocation, history, period }: ChartsRowProps) {
  return (
    <motion.div className="grid gap-6 lg:grid-cols-2" variants={staggerContainer} initial="hidden" animate="visible">
      <motion.div variants={kpiVariants}>
        <Card elevation="raised">
          <CardHeader>
            <CardTitle>Allocation Globale</CardTitle>
          </CardHeader>
          <CardContent>
            <AllocationChart data={allocation} />
          </CardContent>
        </Card>
      </motion.div>
      <motion.div variants={kpiVariants}>
        <Card elevation="raised">
          <CardHeader>
            <CardTitle>Performance du Capital</CardTitle>
          </CardHeader>
          <CardContent>
            {history && history.length > 0 ? (
              <Suspense fallback={<div className={PLACEHOLDER}>Chargement du graphique…</div>}>
                <PortfolioAreaChart data={history} period={period || 365} />
              </Suspense>
            ) : (
              <div className={PLACEHOLDER}>Aucune donnée historique</div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  )
}
