import { useId } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { currencySymbol, formatCurrency } from '@/lib/utils'
import { Loader2 } from 'lucide-react'
import type { CrowdfundingProject } from '../types'
import { NEGATIVE_AMOUNTS, remainingCapital, repaymentAmounts, type RepaymentForm } from './repaymentForm'
import { useMoney } from '../useMoney'

interface RepaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: CrowdfundingProject | undefined
  form: RepaymentForm
  setForm: (form: RepaymentForm) => void
  pending: boolean
  onSubmit: () => void
}

export default function RepaymentDialog({ open, onOpenChange, project, form, setForm, pending, onSubmit }: RepaymentDialogProps) {
  const base = useId()
  const id = (field: string) => `${base}-${field}`
  const { currency } = useMoney()
  const symbol = currencySymbol(currency)
  const { capital, tax, gross: grossAmount, negative } = repaymentAmounts(form)
  const netAmount = grossAmount - tax

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Enregistrer un versement</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor={id('date')}>Date de paiement</Label>
            <Input id={id('date')}
              type="date"
              value={form.payment_date}
              onChange={(e) => setForm({ ...form, payment_date: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor={id('interest')}>{`Intérêts (${symbol})`}</Label>
              <Input id={id('interest')}
                type="number"
                step="0.01"
                min="0"
                value={form.interest_amount}
                onChange={(e) => setForm({ ...form, interest_amount: e.target.value })}
                placeholder="6.72"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor={id('capital')}>{`Capital (${symbol})`}</Label>
              <Input id={id('capital')}
                type="number"
                step="0.01"
                min="0"
                value={form.capital_amount}
                onChange={(e) => setForm({ ...form, capital_amount: e.target.value })}
                placeholder="0.00"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor={id('tax')}>{`Taxes IR + CSG (${symbol})`}</Label>
            <Input id={id('tax')}
              type="number"
              step="0.01"
              min="0"
              value={form.tax_amount}
              onChange={(e) => setForm({ ...form, tax_amount: e.target.value })}
              placeholder="2.03"
            />
          </div>

          {negative && (
            <p role="alert" className="text-xs text-destructive">
              {NEGATIVE_AMOUNTS}
            </p>
          )}

          <div className="rounded-lg border bg-muted/30 p-3 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Montant enregistré (brut)</span>
              <span className={`font-semibold tabular-nums ${grossAmount > 0 ? 'text-gain' : 'text-muted-foreground'}`}>
                {formatCurrency(grossAmount > 0 ? grossAmount : 0, currency)}
              </span>
            </div>
            {tax > 0 && (
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">net après prélèvements</span>
                <span className="tabular-nums text-muted-foreground">
                  {formatCurrency(netAmount > 0 ? netAmount : 0, currency)}
                </span>
              </div>
            )}
            {capital > 0 && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Capital restant dû</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(remainingCapital(project, capital), currency)}
                </span>
              </div>
            )}
          </div>

          <div className="grid gap-2">
            <Label htmlFor={id('notes')}>Notes (optionnel)</Label>
            <Textarea id={id('notes')}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Coupon mensuel mars 2026…"
              rows={2}
            />
          </div>

          <Button onClick={onSubmit} disabled={!form.payment_date || grossAmount <= 0 || negative || pending}>
            {pending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            Enregistrer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
