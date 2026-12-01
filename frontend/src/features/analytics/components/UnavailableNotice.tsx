import { AlertTriangle, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface UnavailableNoticeProps {
  labels: string[]
  onRetry: () => void
}

export default function UnavailableNotice({ labels, onRetry }: UnavailableNoticeProps) {
  if (labels.length === 0) return null
  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="flex items-center gap-2 text-sm text-warning">
        <AlertTriangle className="h-4 w-4 shrink-0" />
        {labels.length > 1 ? 'Analyses indisponibles' : 'Analyse indisponible'} : {labels.join(', ')}.
      </p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="h-4 w-4 mr-2" />
        Relancer ces analyses
      </Button>
    </div>
  )
}
