import { Link2 } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { CrowdfundingProject } from '../types'

interface ProjectLinkSelectProps {
  projects: CrowdfundingProject[]
  value: string
  onChange: (id: string) => void
}

export default function ProjectLinkSelect({ projects, value, onChange }: ProjectLinkSelectProps) {
  return (
    <div className="mt-4 space-y-1.5">
      <p className="text-sm font-medium flex items-center gap-1.5">
        <Link2 className="h-4 w-4 text-muted-foreground" />
        Rattacher à un projet (optionnel)
      </p>
      <Select value={value || 'none'} onValueChange={(v) => onChange(v === 'none' ? '' : v)}>
        <SelectTrigger>
          <SelectValue placeholder="Aucun projet" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="none">Aucun projet</SelectItem>
          {projects.map((p) => (
            <SelectItem key={p.id} value={p.id}>
              {p.project_name || p.platform}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">
        L'audit sera associé au projet sélectionné dans votre portefeuille.
      </p>
    </div>
  )
}
