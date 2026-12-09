export function priorityColor(priority: string) {
  switch (priority) {
    case 'urgent': return 'text-loss'
    case 'high': return 'text-warning'
    default: return 'text-muted-foreground'
  }
}

export function formatTime(dateStr: string) {
  const date = new Date(dateStr)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMin = Math.floor(diffMs / 60000)
  if (diffMin < 1) return "À l'instant"
  if (diffMin < 60) return `${diffMin}min`
  const diffH = Math.floor(diffMin / 60)
  if (diffH < 24) return `${diffH}h`
  const diffD = Math.floor(diffH / 24)
  return `${diffD}j`
}
