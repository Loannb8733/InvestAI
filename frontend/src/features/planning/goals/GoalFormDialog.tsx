import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Loader2, Plus } from 'lucide-react'
import type { GoalKind, GoalPriority, GoalStrategy } from '../types'
import { money } from './scenario'
import { currencySymbol } from '@/lib/utils'
import type { GoalForm } from './useGoalForm'

export function GoalFormDialog({
  open,
  onOpenChange,
  form,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  form: GoalForm
}) {
  const {
    goalType, setGoalType, name, setName, targetAmount, setTargetAmount, deadlineDate, setDeadlineDate,
    priority, setPriority, strategyType, setStrategyType, color, setColor, currency, missing,
  } = form

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        form.clearMessage()
        onOpenChange(next)
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Nouvel objectif
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvel objectif</DialogTitle>
          <DialogDescription>Définis un objectif financier, sa stratégie et son échéance.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="goal-type">Type d'objectif</Label>
            <Select value={goalType} onValueChange={(value) => setGoalType(value as GoalKind)}>
              <SelectTrigger id="goal-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="asset">Investissement (actifs risqués)</SelectItem>
                <SelectItem value="savings">Épargne de sécurité (liquidités, stablecoins)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="goal-name">Nom</Label>
            <Input id="goal-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={goalType === 'savings' ? 'Ex. : Fonds d’urgence 3 mois' : `Ex. : ${money(100000, currency)} de patrimoine`} />
          </div>
          <div>
            <Label htmlFor="goal-target-amount">{`Montant cible (${currencySymbol(currency)})`}</Label>
            <Input id="goal-target-amount" type="number" min={0} value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="100000" />
          </div>
          <div>
            <Label htmlFor="goal-deadline">Date limite</Label>
            <Input id="goal-deadline" type="date" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} />
          </div>
          <div className={`grid gap-3 ${goalType === 'savings' ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div>
              <Label htmlFor="goal-priority">Priorité</Label>
              <Select value={priority} onValueChange={(value) => setPriority(value as GoalPriority)}>
                <SelectTrigger id="goal-priority"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Basse</SelectItem>
                  <SelectItem value="medium">Moyenne</SelectItem>
                  <SelectItem value="high">Haute</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {goalType !== 'savings' && (
              <div>
                <Label htmlFor="goal-strategy">Stratégie</Label>
                <Select value={strategyType} onValueChange={(value) => setStrategyType(value as GoalStrategy)}>
                  <SelectTrigger id="goal-strategy"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conservative">Prudente</SelectItem>
                    <SelectItem value="moderate">Modérée</SelectItem>
                    <SelectItem value="aggressive">Agressive</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          {goalType === 'savings' && (
            <p className="text-xs text-muted-foreground">
              Un objectif d’épargne suit une stratégie prudente et ne compte que tes liquidités (espèces, stablecoins).
            </p>
          )}
          <div>
            <Label htmlFor="goal-color">Couleur</Label>
            <Input id="goal-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-20" />
          </div>
          {missing && (
            <p role="alert" className="text-sm text-destructive">
              {missing}
            </p>
          )}
          <Button onClick={form.submit} disabled={form.isPending} className="w-full">
            {form.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Créer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
