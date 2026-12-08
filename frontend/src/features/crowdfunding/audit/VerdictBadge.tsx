import { AlertTriangle, CheckCircle2, HelpCircle, XCircle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'

const VERDICT_CONFIG = {
  INVESTIR: { color: 'bg-gain text-white', text: 'Investir', icon: CheckCircle2 },
  VIGILANCE: { color: 'bg-warning text-foreground', text: 'Vigilance', icon: AlertTriangle },
  NE_PAS_INVESTIR: { color: 'bg-loss text-white', text: 'Ne pas investir', icon: XCircle },
} as const

const UNKNOWN = { color: 'bg-muted text-foreground', text: 'Verdict non reconnu', icon: HelpCircle }

export default function VerdictBadge({ verdict }: { verdict: string }) {
  const config = VERDICT_CONFIG[verdict as keyof typeof VERDICT_CONFIG] ?? UNKNOWN
  const Icon = config.icon
  return (
    <Badge className={`${config.color} text-sm px-3 py-1`}>
      <Icon className="h-4 w-4 mr-1" strokeWidth={1.5} />
      {config.text}
    </Badge>
  )
}
