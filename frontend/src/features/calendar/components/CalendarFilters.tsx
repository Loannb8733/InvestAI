import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

type Props = {
  showCompleted: boolean
  onShowCompleted: (value: boolean) => void
  incomeOnly: boolean
  onIncomeOnly: (value: boolean) => void
}

export default function CalendarFilters({ showCompleted, onShowCompleted, incomeOnly, onIncomeOnly }: Props) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex items-center gap-2">
        <Checkbox id="show-completed" checked={showCompleted} onCheckedChange={(checked) => onShowCompleted(checked === true)} />
        <Label htmlFor="show-completed">Afficher les complétés</Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="income-only" checked={incomeOnly} onCheckedChange={(checked) => onIncomeOnly(checked === true)} />
        <Label htmlFor="income-only">Revenus uniquement</Label>
      </div>
    </div>
  )
}
