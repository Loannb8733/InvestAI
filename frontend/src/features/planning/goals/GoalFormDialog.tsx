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
    priority, setPriority, strategyType, setStrategyType, color, setColor,
  } = form

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Nouvel objectif
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouvel objectif</DialogTitle>
          <DialogDescription>Définissez un objectif financier avec stratégie et échéance</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="goal-type">Type d'objectif</Label>
            <Select value={goalType} onValueChange={setGoalType}>
              <SelectTrigger id="goal-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="asset">Investissement (actifs risqués)</SelectItem>
                <SelectItem value="savings">Épargne de Sécurité (cash/stables)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="goal-name">Nom</Label>
            <Input id="goal-name" value={name} onChange={(e) => setName(e.target.value)} placeholder={goalType === 'savings' ? "Ex: Fonds d'urgence 3 mois" : "Ex: 100k€ de patrimoine"} />
          </div>
          <div>
            <Label htmlFor="goal-target-amount">Montant cible (€)</Label>
            <Input id="goal-target-amount" type="number" value={targetAmount} onChange={(e) => setTargetAmount(e.target.value)} placeholder="100000" />
          </div>
          <div>
            <Label htmlFor="goal-deadline">Date limite</Label>
            <Input id="goal-deadline" type="date" value={deadlineDate} onChange={(e) => setDeadlineDate(e.target.value)} />
          </div>
          <div className={`grid gap-3 ${goalType === 'savings' ? 'grid-cols-1' : 'grid-cols-2'}`}>
            <div>
              <Label htmlFor="goal-priority">Priorité</Label>
              <Select value={priority} onValueChange={setPriority}>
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
                <Select value={strategyType} onValueChange={setStrategyType}>
                  <SelectTrigger id="goal-strategy"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="conservative">Conservateur</SelectItem>
                    <SelectItem value="moderate">Modéré</SelectItem>
                    <SelectItem value="aggressive">Agressif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
          {goalType === 'savings' && (
            <p className="text-xs text-muted-foreground">
              Les objectifs d'épargne utilisent une stratégie conservatrice et ne comptent que la liquidité (cash, stablecoins).
            </p>
          )}
          <div>
            <Label htmlFor="goal-color">Couleur</Label>
            <Input id="goal-color" type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-10 w-20" />
          </div>
          <Button onClick={form.submit} disabled={form.isPending} className="w-full">
            {form.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
            Créer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
