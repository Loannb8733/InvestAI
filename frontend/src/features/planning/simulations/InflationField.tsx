import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { formatRate, INFLATION_BY_CURRENCY, suggestedInflationHint } from '../inflation'

interface Props {
  id: string
  value: number
  onChange: (rate: number) => void
  userCurrency: string
}

export default function InflationField({ id, value, onChange, userCurrency }: Props) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>Inflation (%)</Label>
      <div className="flex gap-2">
        <Input
          id={id}
          type="number"
          step="0.1"
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
          className="flex-1"
        />
        <Select
          onValueChange={(currency) => {
            const info = INFLATION_BY_CURRENCY[currency]
            if (info) onChange(info.rate)
          }}
        >
          <SelectTrigger className="w-24">
            <SelectValue placeholder={userCurrency} />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(INFLATION_BY_CURRENCY).map(([code, info]) => (
              <SelectItem key={code} value={code}>
                {code} ({formatRate(info.rate)})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <p className="text-xs text-muted-foreground">{suggestedInflationHint(userCurrency)}</p>
    </div>
  )
}
