export default function FlashCard({
  icon: Icon,
  label,
  value,
  subtext,
  variant = 'default',
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
  subtext?: string
  variant?: 'default' | 'success' | 'warning' | 'danger'
  onClick?: () => void
}) {
  const variantStyles = {
    default: 'border-border/50',
    success: 'border-gain/30 bg-gain/5',
    warning: 'border-warning/30 bg-warning/5',
    danger: 'border-loss/30 bg-loss/5',
  }

  const iconColor = {
    default: 'text-muted-foreground',
    success: 'text-gain',
    warning: 'text-warning',
    danger: 'text-loss',
  }

  return (
    <div
      className={`rounded-lg border p-3 flex flex-col gap-1 ${variantStyles[variant]} ${onClick ? 'cursor-pointer hover:bg-muted/50 transition-colors' : ''}`}
      onClick={onClick}
    >
      <div className="flex items-center gap-1.5">
        <Icon className={`h-3.5 w-3.5 ${iconColor[variant]}`} />
        <span className="text-[11px] text-muted-foreground">{label}</span>
      </div>
      <p className="text-lg font-bold tabular-nums leading-tight">{value}</p>
      {subtext && <p className="text-[10px] text-muted-foreground">{subtext}</p>}
    </div>
  )
}
