import { failed } from '@/shared/api/notify'
import { FileText, Download } from 'lucide-react'
import { crowdfundingApi } from '../api'
import type { CrowdfundingProject } from '../types'
import { counted } from '@/lib/utils'
import { decodedName } from './format'

export default function ProjectDocuments({ project }: { project: CrowdfundingProject }) {
  if (!project.documents || project.documents.length === 0) return null

  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground font-medium">{counted(project.documents.length, 'document', 'documents')}</p>
      {project.documents.map((doc) => {
        const name = decodedName(doc.file_name)
        return (
          <div key={doc.id} className="flex items-center gap-1.5 text-xs">
            <FileText className="h-3 w-3 text-muted-foreground shrink-0" aria-hidden="true" />
            <span className="truncate flex-1">{name}</span>
            <button
              aria-label={`Télécharger ${name}`}
              onClick={async () => {
                try {
                  const blob = await crowdfundingApi.downloadDocument(doc.id)
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement('a')
                  a.href = url
                  a.download = name
                  a.click()
                  URL.revokeObjectURL(url)
                } catch (error) {
                  failed('Téléchargement impossible')(error)
                }
              }}
              className="text-muted-foreground hover:text-primary shrink-0"
            >
              <Download className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
