import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { isAutoCondition, isPortfolioCondition, thresholdPlaceholder, thresholdUnit } from '../conditions'
import type { AlertForm } from '../form'
import type { ConditionInfo } from '../types'

export interface AssetOption {
  id: string
  symbol: string
  name?: string | null
}

interface FieldsProps {
  form: AlertForm
  conditions: ConditionInfo[] | undefined
  assets: AssetOption[] | undefined
  update: (patch: Partial<AlertForm>) => void
}

function ConditionField({ form, conditions, update }: Omit<FieldsProps, 'assets'>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor="condition">Condition</Label>
      <Select
        value={form.condition}
        onValueChange={(value) =>
          update({ condition: value, asset_id: isPortfolioCondition(conditions, value) ? '' : form.asset_id })
        }
      >
        <SelectTrigger id="condition">
          <SelectValue placeholder="Sélectionner une condition" />
        </SelectTrigger>
        <SelectContent>
          {conditions?.map((condition) => (
            <SelectItem key={condition.value} value={condition.value}>
              {condition.label}
              {condition.is_portfolio ? ' · portefeuille' : ''}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function AssetField({ form, assets, update }: Omit<FieldsProps, 'conditions'>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor="asset">Actif</Label>
      <Select value={form.asset_id} onValueChange={(value) => update({ asset_id: value })}>
        <SelectTrigger id="asset">
          <SelectValue placeholder="Sélectionner un actif" />
        </SelectTrigger>
        <SelectContent>
          {assets?.map((asset) => (
            <SelectItem key={asset.id} value={asset.id}>
              {asset.symbol} - {asset.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function ThresholdField({ form, conditions, update }: Omit<FieldsProps, 'assets'>) {
  return (
    <div className="grid gap-2">
      <Label htmlFor="threshold">Seuil</Label>
      <div className="flex gap-2">
        <Input
          id="threshold"
          type="number"
          step="0.01"
          placeholder={thresholdPlaceholder(form.condition)}
          value={form.threshold}
          onChange={(e) => update({ threshold: e.target.value })}
          className="flex-1"
        />
        {isPortfolioCondition(conditions, form.condition) ? (
          <div className="flex w-24 items-center justify-center rounded-md border bg-muted/40 text-sm text-muted-foreground">
            {thresholdUnit(conditions, form.condition)}
          </div>
        ) : (
          <Select value={form.currency} onValueChange={(value) => update({ currency: value })}>
            <SelectTrigger className="w-24" aria-label="Devise">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EUR">EUR</SelectItem>
              <SelectItem value="USD">USD</SelectItem>
            </SelectContent>
          </Select>
        )}
      </div>
    </div>
  )
}

function NotifySwitch({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <div className="flex items-center justify-between">
      <Label htmlFor={id}>{label}</Label>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

export default function AlertFormFields(props: FieldsProps) {
  const { form, conditions, update } = props
  const auto = isAutoCondition(form.condition)
  return (
    <div className="grid gap-4 py-4">
      <div className="grid gap-2">
        <Label htmlFor="name">Nom de l'alerte</Label>
        <Input id="name" placeholder="Ex: Alerte BTC hausse" value={form.name} onChange={(e) => update({ name: e.target.value })} />
      </div>
      <ConditionField {...props} />
      {!isPortfolioCondition(conditions, form.condition) && <AssetField {...props} />}
      {!auto && <ThresholdField {...props} />}
      {auto && form.condition && (
        <div className="rounded-lg border bg-muted/50 p-3">
          <p className="text-sm text-muted-foreground">
            {form.condition === 'target_break_even'
              ? 'Le seuil est calculé automatiquement à partir du prix de revient (frais inclus).'
              : 'Alerte déclenchée si la contribution au risque augmente de plus de 20 % en 24 h.'}
          </p>
        </div>
      )}
      <NotifySwitch id="notify_email" label="Notification email" checked={form.notify_email} onChange={(checked) => update({ notify_email: checked })} />
      <NotifySwitch id="notify_in_app" label="Notification dans l'application" checked={form.notify_in_app} onChange={(checked) => update({ notify_in_app: checked })} />
    </div>
  )
}
