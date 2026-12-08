import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export default function XirrUnavailable() {
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="cursor-help text-muted-foreground">—</span>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs">
          Calculable après 30 jours et premiers flux
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
