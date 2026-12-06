import { Badge } from '@/components/ui/badge'

export default function HealthGauge({ score, status }: { score: number; status: string }) {
  const radius = 52
  const stroke = 8
  const circumference = 2 * Math.PI * radius
  const progress = (score / 100) * circumference
  const rotation = -90

  const color =
    score >= 80
      ? 'text-gain'
      : score >= 65
        ? 'text-gain'
        : score >= 50
          ? 'text-warning'
          : score >= 30
            ? 'text-warning'
            : 'text-loss'

  const strokeColor =
    score >= 80
      ? 'oklch(var(--chart-3))'
      : score >= 65
        ? 'oklch(var(--chart-3))'
        : score >= 50
          ? 'oklch(var(--chart-1))'
          : score >= 30
            ? 'oklch(var(--chart-1))'
            : 'oklch(var(--chart-4))'

  const statusLabel: Record<string, string> = {
    excellent: 'Excellent',
    good: 'Bon',
    fair: 'Correct',
    poor: 'Faible',
    critical: 'Critique',
    unknown: '—',
  }

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative h-[128px] w-[128px]">
        <svg className="h-full w-full" viewBox="0 0 128 128">
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            strokeWidth={stroke}
            className="stroke-muted"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            fill="none"
            strokeWidth={stroke}
            stroke={strokeColor}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
            transform={`rotate(${rotation} 64 64)`}
            className="transition-all duration-700 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-serif font-medium tabular-nums ${color}`}>{score}</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">
            / 100
          </span>
        </div>
      </div>
      <Badge
        variant="outline"
        className={`text-[10px] ${
          score >= 65
            ? 'border-gain/30 text-gain bg-gain/10'
            : score >= 50
              ? 'border-warning/30 text-warning bg-warning/10'
              : 'border-loss/30 text-loss bg-loss/10'
        }`}
      >
        {statusLabel[status] ?? status}
      </Badge>
    </div>
  )
}
