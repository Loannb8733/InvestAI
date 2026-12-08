import type { Dispatch, SetStateAction } from 'react'
import { Label } from '@/components/ui/label'
import { Upload, FileText, X } from 'lucide-react'

interface ProjectFilesInputProps {
  files: File[]
  setFiles: Dispatch<SetStateAction<File[]>>
}

export default function ProjectFilesInput({ files, setFiles }: ProjectFilesInputProps) {
  return (
    <div className="grid gap-2">
      <Label>Documents PDF (optionnel)</Label>
      <div
        className="border-2 border-dashed rounded-lg p-4 text-center cursor-pointer hover:border-primary/50 transition-colors"
        onClick={() => document.getElementById('pdf-upload')?.click()}
      >
        <Upload className="h-6 w-6 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">
          Cliquez pour ajouter des PDFs (max 5, 10 MB chacun)
        </p>
        <input
          id="pdf-upload"
          type="file"
          accept=".pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            const newFiles = Array.from(e.target.files || [])
            setFiles((prev) => [...prev, ...newFiles].slice(0, 5))
            e.target.value = ''
          }}
        />
      </div>
      {files.length > 0 && (
        <div className="space-y-1">
          {files.map((f, i) => (
            <div key={i} className="flex items-center gap-2 text-sm bg-muted rounded px-2 py-1">
              <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <span className="truncate flex-1">{f.name}</span>
              <span className="text-muted-foreground shrink-0">
                {(f.size / 1024).toFixed(0)} KB
              </span>
              <button
                type="button"
                onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                className="text-muted-foreground hover:text-destructive"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
