import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Plus, X } from 'lucide-react'
import { emptyRow, FREQUENCY_OPTIONS, TEMPLATE_OPTIONS, type Row, type SimulatorForm, type TemplateKind } from '../simulatorModel'

const ROW_LABELS: Record<TemplateKind, { symbol: boolean; a: string; b?: string; add: string }> = {
  dca: { symbol: true, a: 'Part (%)', add: 'Ajouter un actif' },
  vca: { symbol: true, a: '', add: '' },
  profit_taking: { symbol: false, a: 'Prix de déclenchement (€)', b: 'Part à vendre (%)', add: 'Ajouter un palier' },
  rebalance: { symbol: true, a: 'Cible (%)', b: 'Valeur actuelle (€)', add: 'Ajouter un actif' },
}

export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      {children}
    </div>
  )
}

interface FieldsProps {
  form: SimulatorForm
  update: (patch: Partial<SimulatorForm>) => void
}

function TextField({ id, label, value, onChange, placeholder, mode = 'decimal' }: { id: string; label: string; value: string; onChange: (value: string) => void; placeholder?: string; mode?: 'decimal' | 'numeric' }) {
  return (
    <Field id={id} label={label}>
      <Input id={id} inputMode={mode} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </Field>
  )
}

export function TemplateField({ form, update }: FieldsProps) {
  const hint = TEMPLATE_OPTIONS.find((t) => t.value === form.template)?.hint
  return (
    <Field id="sim-template" label="Modèle">
      <Select value={form.template} onValueChange={(v) => update({ template: v as TemplateKind, rows: [emptyRow()], symbol: '', amount: '' })}>
        <SelectTrigger id="sim-template" aria-label="Modèle">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {TEMPLATE_OPTIONS.map((t) => (
            <SelectItem key={t.value} value={t.value}>
              {t.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </Field>
  )
}

export function TemplateParamsFields({ form, update }: FieldsProps) {
  const t = form.template
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {(t === 'vca' || t === 'profit_taking') && (
        <Field id="sim-symbol" label="Actif">
          <Input id="sim-symbol" value={form.symbol} onChange={(e) => update({ symbol: e.target.value.toUpperCase() })} placeholder="Symbole" />
        </Field>
      )}
      {t === 'dca' && <TextField id="sim-amount" label="Budget par échéance (€)" value={form.amount} onChange={(amount) => update({ amount })} placeholder="Montant choisi" />}
      {t === 'vca' && (
        <>
          <TextField id="sim-amount" label="Hausse de la valeur visée par échéance (€)" value={form.amount} onChange={(amount) => update({ amount })} placeholder="Montant choisi" />
          <TextField id="sim-max" label="Plafond par échéance (€, facultatif)" value={form.maxPerPeriod} onChange={(maxPerPeriod) => update({ maxPerPeriod })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={form.allowSell} onChange={(e) => update({ allowSell: e.target.checked })} />
            Vendre l’excédent quand la ligne dépasse la cible
          </label>
        </>
      )}
      {t === 'profit_taking' && <TextField id="sim-quantity" label="Quantité concernée" value={form.quantity} onChange={(quantity) => update({ quantity })} placeholder="Quantité choisie" />}
      {t === 'rebalance' && (
        <>
          <TextField id="sim-contribution" label="Apport à répartir (€, facultatif)" value={form.contribution} onChange={(contribution) => update({ contribution })} />
          <TextField id="sim-threshold" label="Seuil d’écart avant d’agir (points, facultatif)" value={form.threshold} onChange={(threshold) => update({ threshold })} />
        </>
      )}
    </div>
  )
}

export function RowsFields({ form, update }: FieldsProps) {
  const labels = ROW_LABELS[form.template]
  const updateRow = (idx: number, field: keyof Row, value: string) =>
    update({ rows: form.rows.map((r, i) => (i === idx ? { ...r, [field]: value } : r)) })
  if (form.template === 'vca') return null
  return (
    <div className="space-y-2">
      {form.rows.map((row, idx) => (
        <div key={idx} className="flex items-end gap-2">
          {labels.symbol && (
            <Field id={`sim-row-symbol-${idx}`} label={`Actif ${idx + 1}`}>
              <Input id={`sim-row-symbol-${idx}`} value={row.symbol} onChange={(e) => updateRow(idx, 'symbol', e.target.value.toUpperCase())} placeholder="Symbole" />
            </Field>
          )}
          <TextField id={`sim-row-a-${idx}`} label={`${labels.a} ${idx + 1}`} value={row.a} onChange={(value) => updateRow(idx, 'a', value)} />
          {labels.b && <TextField id={`sim-row-b-${idx}`} label={`${labels.b} ${idx + 1}`} value={row.b} onChange={(value) => updateRow(idx, 'b', value)} />}
          {form.rows.length > 1 && (
            <Button type="button" variant="ghost" size="sm" aria-label={`Retirer la ligne ${idx + 1}`} onClick={() => update({ rows: form.rows.filter((_, i) => i !== idx) })}>
              <X className="h-3 w-3" />
            </Button>
          )}
        </div>
      ))}
      <Button type="button" variant="outline" size="sm" onClick={() => update({ rows: [...form.rows, emptyRow()] })}>
        <Plus className="h-3 w-3 mr-1" />
        {labels.add}
      </Button>
    </div>
  )
}

export function CadenceFields({ form, update }: FieldsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {form.template !== 'profit_taking' && (
        <>
          <Field id="sim-frequency" label="Fréquence">
            <Select value={form.frequency} onValueChange={(v) => update({ frequency: v as SimulatorForm['frequency'] })}>
              <SelectTrigger id="sim-frequency" aria-label="Fréquence">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FREQUENCY_OPTIONS.map((f) => (
                  <SelectItem key={f.value} value={f.value}>
                    {f.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <TextField id="sim-periods" label="Nombre d’échéances" mode="numeric" value={form.periods} onChange={(periods) => update({ periods })} />
          <Field id="sim-start" label="Première échéance">
            <Input id="sim-start" type="date" value={form.startDate} onChange={(e) => update({ startDate: e.target.value })} />
          </Field>
        </>
      )}
      <Field id="sim-backtest" label="Simuler sur l’historique depuis (facultatif)">
        <Input id="sim-backtest" type="date" value={form.backtestStart} onChange={(e) => update({ backtestStart: e.target.value })} />
      </Field>
    </div>
  )
}
