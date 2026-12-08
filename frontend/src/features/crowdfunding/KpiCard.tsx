import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { Card, CardContent, CardHeader } from '@/components/ui/card'

type KpiProps = { label: string; icon: LucideIcon; iconClass: string; value: ReactNode; valueClass?: string; children: ReactNode }

export default function KpiCard({ label, icon: Icon, iconClass, value, valueClass = '', children }: KpiProps) {
  return (
    <Card elevation="raised" className="spot-card" role="group" aria-label={label}>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <p className="text-sm font-medium">{label}</p>
        <Icon aria-hidden className={`h-4 w-4 ${iconClass}`} />
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-serif font-medium ${valueClass}`}>{value}</div>
        <p className="text-xs text-muted-foreground">{children}</p>
      </CardContent>
    </Card>
  )
}
