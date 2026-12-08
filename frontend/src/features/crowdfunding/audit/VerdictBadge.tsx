import { AlertTriangle, CheckCircle2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

const VERDICT_CONFIG = {
  INVESTIR: { color: 'bg-gain text-white', text: 'Investir', icon: CheckCircle2 },
  VIGILANCE: { color: 'bg-warning text-foreground', text: 'Vigilance', icon: AlertTriangle },
  NE_PAS_INVESTIR: { color: 'bg-loss text-white', text: 'Ne pas investir', icon: AlertTriangle },
} as const

export default function VerdictBadge({ verdict }: { verdict: string }) {
  const config = VERDICT_CONFIG[verdict as keyof typeof VERDICT_CONFIG] || VERDICT_CONFIG.VIGILANCE
  const Icon = config.icon
  return (
    <Badge className={`${config.color} text-sm px-3 py-1`}>
      <Icon className="h-4 w-4 mr-1" strokeWidth={1.5} />
      {config.text}
    </Badge>
  )
}
