import { Badge } from '@/components/ui/badge'

export const probBadge = (label: string) => {
  if (label === 'Forte')
    return <Badge className="bg-gain/15 text-gain border-gain/30">Probabilité : Forte</Badge>
  if (label === 'Moyenne')
    return <Badge className="bg-warning/15 text-warning border-warning/30">Probabilité : Moyenne</Badge>
  return <Badge className="bg-loss/15 text-loss border-loss/30">Probabilité : Faible</Badge>
}

export const priorityBadge = (p: string) => {
  if (p === 'high') return <Badge variant="destructive" className="text-[10px] px-1.5">Haute</Badge>
  if (p === 'low') return <Badge variant="outline" className="text-[10px] px-1.5">Basse</Badge>
  return null
}

export const strategyLabel = (s: string) => {
  if (s === 'aggressive') return 'Agressif'
  if (s === 'conservative') return 'Conservateur'
  return 'Modéré'
}
