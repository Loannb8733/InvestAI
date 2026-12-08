import { Link2, ShieldCheck } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import DiversificationRadar from '@/components/analytics/DiversificationRadar'
import AuditHistory from '@/features/crowdfunding/audit/AuditHistory'
import AuditResults from '@/features/crowdfunding/audit/AuditResults'
import AuditUpload from '@/features/crowdfunding/audit/AuditUpload'
import { useAuditLab } from '@/features/crowdfunding/audit/useAuditLab'

export default function CrowdfundingAuditLabPage() {
  const lab = useAuditLab()
  const { currentAudit } = lab

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-serif font-medium flex items-center gap-2">
          <ShieldCheck className="h-8 w-8" />
          Audit Lab
        </h1>
        <p className="text-muted-foreground">
          Analyse un projet de crowdfunding à partir de ses documents (plaquette ou fiche d’informations clés) pour obtenir un audit complet
        </p>
      </div>

      {!currentAudit && (
        <AuditUpload
          dropzone={lab.dropzone}
          files={lab.files}
          refused={lab.refused}
          onRemove={lab.removeFile}
          projects={lab.projects}
          projectsFailed={lab.projectsFailed}
          onRetryProjects={lab.retryProjects}
          selectedProjectId={lab.selectedProjectId}
          onSelectProject={lab.setSelectedProjectId}
          onAnalyze={lab.analyze}
          analyzing={lab.analyzing}
          error={lab.analyzeError}
        />
      )}

      {currentAudit && (
        <>
          <div className="flex items-center justify-between gap-2">
            {lab.linkedProjectName ? (
              <Badge variant="outline" className="flex items-center gap-1.5 px-3 py-1">
                <Link2 className="h-3.5 w-3.5" />
                Rattaché à {lab.linkedProjectName}
              </Badge>
            ) : (
              <span />
            )}
            <Button variant="outline" onClick={() => lab.setCurrentAudit(null)}>
              Nouvelle analyse
            </Button>
          </div>
          <AuditResults audit={currentAudit} />
          <DiversificationRadar audit={currentAudit} />
        </>
      )}

      {!currentAudit && (
        <AuditHistory
          audits={lab.audits}
          loading={lab.auditsLoading}
          failed={lab.auditsFailed}
          onRetry={lab.retryAudits}
          open={lab.showHistory}
          onToggle={lab.toggleHistory}
          onSelect={lab.setCurrentAudit}
        />
      )}
    </div>
  )
}
