import type { DropzoneState } from 'react-dropzone'
import { AlertTriangle, FileText, Loader2, ShieldCheck, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { CrowdfundingProject } from '../types'
import ProjectLinkSelect from './ProjectLinkSelect'

interface AuditUploadProps {
  dropzone: Pick<DropzoneState, 'getRootProps' | 'getInputProps' | 'isDragActive'>
  files: File[]
  onRemove: (index: number) => void
  projects: CrowdfundingProject[]
  selectedProjectId: string
  onSelectProject: (id: string) => void
  onAnalyze: () => void
  analyzing: boolean
  error: string | null
}

export default function AuditUpload({
  dropzone: { getRootProps, getInputProps, isDragActive },
  files,
  onRemove,
  projects,
  selectedProjectId,
  onSelectProject,
  onAnalyze,
  analyzing,
  error,
}: AuditUploadProps) {
  return (
    <Card elevation="raised">
      <CardContent className="pt-6">
        <div
          {...getRootProps()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragActive
              ? 'border-accent bg-accent dark:bg-accent/20'
              : 'border-muted-foreground/25 hover:border-muted-foreground/50'
          }`}
        >
          <input {...getInputProps()} />
          <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          {isDragActive ? (
            <p className="text-accent font-medium">Déposez les fichiers ici...</p>
          ) : (
            <div>
              <p className="font-medium">
                Glissez-déposez vos PDFs ici, ou cliquez pour sélectionner
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                PDF uniquement — max 5 fichiers, 10 MB chacun
              </p>
            </div>
          )}
        </div>

        {files.length > 0 && (
          <div className="mt-4 space-y-2">
            {files.map((file, i) => (
              <div
                key={`${file.name}-${i}`}
                className="flex items-center justify-between bg-muted/50 rounded-lg px-4 py-2"
              >
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-loss" />
                  <span className="text-sm font-medium">{file.name}</span>
                  <span className="text-xs text-muted-foreground">
                    ({(file.size / 1024 / 1024).toFixed(1)} MB)
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(i)}
                  className="h-6 w-6 tap-target"
                  aria-label="Retirer ce fichier"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}

            {projects.length > 0 && (
              <ProjectLinkSelect projects={projects} value={selectedProjectId} onChange={onSelectProject} />
            )}

            <Button className="w-full mt-4" size="lg" onClick={onAnalyze} disabled={analyzing}>
              {analyzing ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Analyse en cours... (30-60 secondes)
                </>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5 mr-2" />
                  Analyser {files.length} document{files.length > 1 ? 's' : ''}
                </>
              )}
            </Button>

            {error !== null && (
              <div className="mt-3 p-3 bg-loss dark:bg-loss/20 border border-loss dark:border-loss rounded-lg">
                <p className="text-sm text-loss dark:text-loss flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0" />
                  {error}
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
