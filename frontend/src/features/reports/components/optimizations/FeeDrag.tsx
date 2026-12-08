import { Info } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { formatCurrency } from '@/lib/utils'

const GROWTH = 0.05

interface Props {
  portfolioValue: number
  feeRate: number
}

function CompoundedCost({ value }: { value: number }) {
  return (
    <div>
      <TooltipProvider delayDuration={100}>
        <Tooltip>
          <TooltipTrigger asChild>
            <span className="text-xs text-muted-foreground cursor-help inline-flex items-center gap-1">
              Coût composé sur 10 ans
              <Info className="h-3 w-3" />
            </span>
          </TooltipTrigger>
          <TooltipContent className="max-w-xs">
            <p className="text-sm">
              Écart de capitalisation dû aux frais, à taille de portefeuille constante et
              hypothèse de rendement 5 %/an : V × ((1+5 %)¹⁰ − (1+5 %−frais)¹⁰).
            </p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
      <p className="text-lg font-semibold tabular text-loss">≈ {formatCurrency(value)}</p>
    </div>
  )
}

export default function FeeDrag({ portfolioValue, feeRate }: Props) {
  const compounded10y =
    feeRate < GROWTH ? portfolioValue * (Math.pow(1 + GROWTH, 10) - Math.pow(1 + GROWTH - feeRate, 10)) : null
  const costPerTenthPercent = portfolioValue * (Math.pow(1.05, 10) - Math.pow(1.049, 10))

  return (
    <Card elevation="raised">
      <CardContent className="pt-4 flex flex-wrap items-center gap-x-6 gap-y-2">
        <div>
          <span className="text-xs text-muted-foreground">Frais annualisés</span>
          <p className={`text-lg font-semibold tabular ${feeRate > 0.005 ? 'text-warning' : 'text-foreground'}`}>
            {(feeRate * 100).toFixed(2)} % <span className="text-xs font-normal text-muted-foreground">du portefeuille</span>
          </p>
        </div>
        {compounded10y !== null && <CompoundedCost value={compounded10y} />}
        {portfolioValue > 0 && (
          <p className="text-xs text-muted-foreground basis-full">
            Chaque 0,1 % de frais annuels coûte ≈ {formatCurrency(costPerTenthPercent)} sur 10 ans à
            taille de portefeuille constante.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
