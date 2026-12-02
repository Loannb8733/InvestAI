import { percent } from '@/shared/lib/numberFormat'
import { BAR_COLOR, REGIME_LABEL, sortedProbabilities } from '../regimes'

export default function ProbabilityBars({ probabilities }: { probabilities: Record<string, unknown> }) {
  return (
    <div className="space-y-1.5">
      {sortedProbabilities(probabilities).map(([phase, prob]) => (
        <div key={phase} className="flex items-center gap-2">
          <span className="text-xs w-14 text-muted-foreground capitalize">
            {REGIME_LABEL[phase] || phase}
          </span>
          <div className="flex-1 h-1.5 rounded-full bg-muted overflow-hidden">
            <div className={`h-full rounded-full ${BAR_COLOR[phase] || 'bg-gray-400'}`} style={{ width: `${(prob * 100).toFixed(1)}%` }} />
          </div>
          <span className="text-xs text-muted-foreground w-12 text-right">{percent(prob * 100, 1)}</span>
        </div>
      ))}
    </div>
  )
}
