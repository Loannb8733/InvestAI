import { useId, useState, type Dispatch, type SetStateAction } from 'react'
import { Label } from '@/components/ui/label'
import { Upload, FileText, X } from 'lucide-react'
import { fileSize } from '../format'

const MAX_FILES = 5
const MAX_SIZE = 10 * 1024 * 1024

interface ProjectFilesInputProps {
  files: File[]
  setFiles: Dispatch<SetStateAction<File[]>>
}

function isPdf(file: File) {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
}

function sortFiles(current: File[], added: File[]) {
  const problems: string[] = []
  const accepted: File[] = []
  const refused: string[] = []
  for (const file of added) {
    if (!isPdf(file)) problems.push(`${file.name} n’est pas un PDF.`)
    else if (file.size > MAX_SIZE) problems.push(`${file.name} dépasse 10 Mo.`)
    else if (current.length + accepted.length >= MAX_FILES) refused.push(file.name)
    else accepted.push(file)
  }
  if (refused.length > 0) {
    const verb = refused.length > 1 ? 'n’ont pas été ajoutés' : 'n’a pas été ajouté'
    problems.push(`${MAX_FILES} documents au maximum : ${refused.join(', ')} ${verb}.`)
  }
  return { accepted, problems }
}

export default function ProjectFilesInput({ files, setFiles }: ProjectFilesInputProps) {
  const inputId = useId()
  const [problems, setProblems] = useState<string[]>([])

  return (
    <div className="grid gap-2">
      <Label htmlFor={inputId}>Documents PDF (optionnel)</Label>
      <label
        htmlFor={inputId}
        className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
      >
        <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-2" aria-hidden="true" />
        <span className="block text-sm text-muted-foreground">Clique pour ajouter des PDF (5 au maximum, 10 Mo chacun)</span>
      </label>
      <input
        id={inputId}
        type="file"
        accept=".pdf,application/pdf"
        multiple
        className="sr-only"
        onChange={(e) => {
          const result = sortFiles(files, Array.from(e.target.files || []))
          setFiles((prev) => [...prev, ...result.accepted])
          setProblems(result.problems)
          e.target.value = ''
        }}
      />
      {problems.length > 0 && (
        <div role="alert" className="text-xs text-destructive space-y-0.5">
          {problems.map((problem) => (
            <p key={problem}>{problem}</p>
          ))}
        </div>
      )}
      {files.length > 0 && (
        <div className="space-y-1">
          {files.map((f, i) => (
            <div key={`${f.name}-${i}`} className="flex items-center gap-2 text-sm bg-muted rounded px-2 py-1">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" aria-hidden="true" />
              <span className="truncate flex-1">{f.name}</span>
              <span className="text-muted-foreground shrink-0">{fileSize(f.size)}</span>
              <button
                type="button"
                aria-label={`Retirer ${f.name}`}
                onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
