import { Button } from '@/components/ui/button'
import { ShieldCheck, X } from 'lucide-react'
import type { CrowdfundingProject } from '../types'
import { HEALTH_CONFIG, getScheduleHealth } from './crowdfunding-projets'
import PaymentTimeline from './PaymentTimeline'
import StressTestSlider from './StressTestSlider'

interface SentinelPanelProps {
  project: CrowdfundingProject
  onClose: () => void
}

export default function SentinelPanel({ project, onClose }: SentinelPanelProps) {
  return (
    <div className="relative rounded-lg border border-border bg-card overflow-hidden">
      <div className="relative flex items-center justify-between border-b border-border/50 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${HEALTH_CONFIG[getScheduleHealth(project)].dot} ${getScheduleHealth(project) === 'danger' ? 'animate-pulse' : ''}`} />
          <div>
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" />
              Sentinel — {project.project_name || project.platform}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Échéancier contractuel et simulation de stress
            </p>
          </div>
        </div>
        <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onClose} aria-label="Fermer le panneau Sentinel">
          <X className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="relative grid lg:grid-cols-5 gap-0 divide-x divide-border/50">
        <div className="lg:col-span-3 p-6">
          <PaymentTimeline project={project} />
        </div>
        <div className="lg:col-span-2 p-6">
          <StressTestSlider projectId={project.id} />
        </div>
      </div>
    </div>
  )
}
