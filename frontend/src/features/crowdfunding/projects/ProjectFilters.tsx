import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { STATUS_LABELS } from '../types'

interface ProjectFiltersProps {
  statusFilter: string
  onStatusFilterChange: (value: string) => void
  sortBy: string
  onSortByChange: (value: string) => void
}

export default function ProjectFilters({ statusFilter, onStatusFilterChange, sortBy, onSortByChange }: ProjectFiltersProps) {
  return (
    <div className="flex gap-2 flex-wrap">
      <Select value={statusFilter} onValueChange={onStatusFilterChange}>
        <SelectTrigger className="w-48" aria-label="Filtrer par statut">
          <SelectValue placeholder="Filtrer par statut" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Tous les statuts</SelectItem>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <SelectItem key={k} value={k}>{v}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={sortBy} onValueChange={onSortByChange}>
        <SelectTrigger className="w-52" aria-label="Trier les projets">
          <SelectValue placeholder="Trier par…" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="date_desc">Date (récent)</SelectItem>
          <SelectItem value="date_asc">Date (ancien)</SelectItem>
          <SelectItem value="amount_desc">Montant (décroissant)</SelectItem>
          <SelectItem value="amount_asc">Montant (croissant)</SelectItem>
          <SelectItem value="rate_desc">Taux (décroissant)</SelectItem>
          <SelectItem value="rate_asc">Taux (croissant)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
