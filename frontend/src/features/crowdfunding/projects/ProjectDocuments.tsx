import { useToast } from '@/hooks/use-toast'
import { FileText, Download } from 'lucide-react'
import { crowdfundingApi } from '../api'
import type { CrowdfundingProject } from '../types'

export default function ProjectDocuments({ project }: { project: CrowdfundingProject }) {
  const { toast } = useToast()
  if (!project.documents || project.documents.length === 0) return null

  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground font-medium">
        {project.documents.length} document(s)
      </p>
      {project.documents.map((doc) => (
        <div key={doc.id} className="flex items-center gap-1.5 text-xs">
          <FileText className="h-3 w-3 text-muted-foreground shrink-0" />
          <span className="truncate flex-1">{doc.file_name}</span>
          <button
            onClick={async () => {
              try {
                const blob = await crowdfundingApi.downloadDocument(doc.id)
                const url = URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = doc.file_name
                a.click()
                URL.revokeObjectURL(url)
              } catch {
                toast({ title: 'Erreur de téléchargement', variant: 'destructive' })
              }
            }}
            className="text-muted-foreground hover:text-primary shrink-0"
          >
            <Download className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  )
}
