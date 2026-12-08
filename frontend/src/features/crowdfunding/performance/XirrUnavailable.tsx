import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

export default function XirrUnavailable() {
  return (
    <TooltipProvider delayDuration={100}>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-label="XIRR non calculable : calculable après 30 jours et premiers flux"
            className="cursor-help rounded-sm text-muted-foreground"
          >
            —
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs text-xs">
          Calculable après 30 jours et premiers flux
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}
