import type { ReactNode } from 'react'
import { AlertCircle, Bell, Building, Calendar as CalendarIcon, Percent, RefreshCw, TrendingUp } from 'lucide-react'

const ICONS: Record<string, ReactNode> = {
  dividend: <TrendingUp className="h-4 w-4" />,
  rent: <Building className="h-4 w-4" />,
  interest: <Percent className="h-4 w-4" />,
  payment_due: <AlertCircle className="h-4 w-4" />,
  rebalance: <RefreshCw className="h-4 w-4" />,
  tax_deadline: <CalendarIcon className="h-4 w-4" />,
  reminder: <Bell className="h-4 w-4" />,
  other: <CalendarIcon className="h-4 w-4" />,
}

export default function EventTypeIcon({ type }: { type: string }) {
  return ICONS[type]
}
