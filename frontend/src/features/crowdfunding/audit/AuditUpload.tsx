import type { DropzoneState } from 'react-dropzone'
import { AlertTriangle, FileText, Loader2, ShieldCheck, Upload, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { CrowdfundingProject } from '../types'
import { fileSize } from '../format'
import ProjectLinkSelect from './ProjectLinkSelect'

interface AuditUploadProps {
  dropzone: Pick<DropzoneState, 'getRootProps' | 'getInputProps' | 'isDragActive'>
  files: File[]
  refused: string[]
  onRemove: (index: number) => void
  projects: CrowdfundingProject[]
  projectsFailed: boolean
  onRetryProjects: () => void
  selectedProjectId: string
  onSelectProject: (id: string) => void
  onAnalyze: () => void
  analyzing: boolean
  error: string | null
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div role="alert" className="mt-3 p-3 bg-loss/10 border border-loss rounded-lg text-sm text-loss flex items-start gap-2">
      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
      <div>{children}</div>
    </div>
  )
}

export default function AuditUpload(props: AuditUploadProps) {
  const { dropzone, files, refused, onRemove, projects, analyzing, error } = props
  const { getRootProps, getInputProps, isDragActive } = dropzone
  return (
    <Card elevation="raised">
      <CardContent className="pt-6">
        <div
          {...getRootProps()}
          aria-disabled={analyzing}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            analyzing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
          } ${isDragActive ? 'border-accent bg-accent/20' : 'border-muted-foreground/25 hover:border-muted-foreground/50'}`}
        >
          <input {...getInputProps()} aria-label="Choisir des PDF à analyser" />
          <Upload className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          {isDragActive ? (
            <p className="text-accent font-medium">Dépose les fichiers ici…</p>
          ) : (
            <div>
              <p className="font-medium">Glisse tes PDF ici ou clique pour les choisir</p>
              <p className="text-sm text-muted-foreground mt-1">PDF uniquement, 5 fichiers maximum, 10 Mo chacun</p>
            </div>
          )}
        </div>

        {refused.length > 0 && (
          <Alert>
            <p>Fichiers écartés :</p>
            <ul>{refused.map((r) => <li key={r}>{r}</li>)}</ul>
          </Alert>
        )}

        {props.projectsFailed && (
          <Alert>
            <p>Impossible de charger tes projets pour le rattachement.</p>
            <Button variant="outline" size="sm" className="mt-2" onClick={props.onRetryProjects}>Réessayer</Button>
          </Alert>
        )}

        {files.length > 0 && (
          <div className="mt-4 space-y-2">
            {files.map((file, i) => (
              <div key={file.name} className="flex items-center justify-between bg-muted/50 rounded-lg px-4 py-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-loss" />
                  <span className="text-sm font-medium">{file.name}</span>
                  <span className="text-xs text-muted-foreground">{`(${fileSize(file.size)})`}</span>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onRemove(i)}
                  disabled={analyzing}
                  className="h-6 w-6 tap-target"
                  aria-label={`Retirer ${file.name}`}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}

            {projects.length > 0 && (
              <ProjectLinkSelect
                projects={projects}
                value={props.selectedProjectId}
                onChange={props.onSelectProject}
                disabled={analyzing}
              />
            )}

            <Button className="w-full mt-4" size="lg" onClick={props.onAnalyze} disabled={analyzing} aria-busy={analyzing}>
              {analyzing ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  <span role="status">Analyse en cours… (30 à 60 secondes)</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-5 w-5 mr-2" />
                  Analyser {files.length > 1 ? `${files.length} documents` : 'le document'}
                </>
              )}
            </Button>

            {error !== null && <Alert><p>{error}</p></Alert>}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
