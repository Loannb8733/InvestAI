import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency } from '@/lib/utils'
import { CheckCircle2 } from 'lucide-react'
import type { Goal } from '../types'

export function ReachedGoals({ goals }: { goals: Goal[] }) {
  return (
    <div>
      <h2 className="text-lg font-semibold flex items-center gap-2 mb-3">
        <CheckCircle2 className="h-5 w-5 text-gain" />
        Objectifs atteints
      </h2>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {goals.map((goal) => (
          <Card key={goal.id} elevation="raised" className="opacity-75">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="h-3 w-3 rounded-full bg-gain" />
                <div>
                  <p className="font-medium">{goal.name}</p>
                  <p className="text-sm text-gain">{formatCurrency(goal.target_amount)} atteint</p>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}
