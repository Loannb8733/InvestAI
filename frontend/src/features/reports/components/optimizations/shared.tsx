import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import SharedEmptyState from '@/components/ui/empty-state'
import { DollarSign } from 'lucide-react'
import { RETRY_LATER } from '@/shared/api/notify'

export function Loader() {
  return (
    <Card>
      <CardHeader>
        <Skeleton className="h-5 w-48" />
        <Skeleton className="h-4 w-72 mt-1" />
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-4/6" />
        <div className="flex gap-3 mt-4">
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-24" />
        </div>
      </CardContent>
    </Card>
  )
}

export function SectionEmptyState({ message }: { message: string }) {
  return <SharedEmptyState icon={DollarSign} title={message} />
}

interface SectionErrorProps {
  title: string
  retrying: boolean
  onRetry: () => void
}

export function SectionError({ title, retrying, onRetry }: SectionErrorProps) {
  return (
    <SharedEmptyState
      variant="error"
      title={title}
      description={RETRY_LATER}
      action={
        <Button variant="outline" size="sm" disabled={retrying} onClick={onRetry}>
          Réessayer
        </Button>
      }
    />
  )
}
