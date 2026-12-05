import { Bell, BellOff, Trash2 } from 'lucide-react'
import { AssetIconCompact } from '@/components/ui/asset-icon'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { TableCell, TableRow } from '@/components/ui/table'
import { formatCurrency } from '@/lib/utils'
import { thresholdText, VOLATILITY_TRIGGER } from '../conditions'
import type { Alert } from '../types'
import ConditionIcon from './ConditionIcon'

interface AlertRowProps {
  alert: Alert
  conditionLabel: string
  onToggle: (alert: Alert) => void
  onDelete: (alert: Alert) => void
}

function Threshold({ alert }: { alert: Alert }) {
  if (alert.condition === 'target_break_even') return <span className="text-xs text-muted-foreground">Auto (prix de revient)</span>
  if (alert.condition === 'volatility_spike') return <span className="text-xs text-muted-foreground">{VOLATILITY_TRIGGER}</span>
  return thresholdText(alert.condition, alert.threshold) ?? formatCurrency(alert.threshold, alert.currency)
}

export default function AlertRow({ alert, conditionLabel, onToggle, onDelete }: AlertRowProps) {
  return (
    <TableRow>
      <TableCell className="font-medium">{alert.name}</TableCell>
      <TableCell>
        {alert.asset_symbol && (
          <AssetIconCompact symbol={alert.asset_symbol} name={alert.asset_name || undefined} assetType="crypto" size={32} />
        )}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <ConditionIcon condition={alert.condition} />
          <span>{conditionLabel}</span>
        </div>
      </TableCell>
      <TableCell>
        <Threshold alert={alert} />
      </TableCell>
      <TableCell>
        <Badge variant="secondary">
          {alert.triggered_count}
        </Badge>
      </TableCell>
      <TableCell>
        <Badge variant={alert.is_active ? 'default' : 'secondary'}>
          {alert.is_active ? 'Active' : 'Inactive'}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="icon" onClick={() => onToggle(alert)} title={alert.is_active ? 'Désactiver' : 'Activer'}>
            {alert.is_active ? <BellOff className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onDelete(alert)}
            className="text-destructive hover:text-destructive"
            aria-label="Supprimer l'alerte"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  )
}
