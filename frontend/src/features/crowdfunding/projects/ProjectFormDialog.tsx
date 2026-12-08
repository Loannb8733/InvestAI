import type { Dispatch, SetStateAction } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Plus, Loader2 } from 'lucide-react'
import { isFormIncomplete, type ProjectForm } from './projectForm'
import ProjectFormFields from './ProjectFormFields'
import ProjectFilesInput from './ProjectFilesInput'

interface ProjectFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: boolean
  form: ProjectForm
  setForm: (form: ProjectForm) => void
  files: File[]
  setFiles: Dispatch<SetStateAction<File[]>>
  busy: boolean
  unchanged: boolean
  onSubmit: () => void
}

export default function ProjectFormDialog({
  open,
  onOpenChange,
  editing,
  form,
  setForm,
  files,
  setFiles,
  busy,
  unchanged,
  onSubmit,
}: ProjectFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Ajouter un projet
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editing ? 'Modifier le projet' : 'Nouveau projet'}</DialogTitle>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <ProjectFormFields form={form} setForm={setForm} />
          <ProjectFilesInput files={files} setFiles={setFiles} />
          <Button onClick={onSubmit} disabled={isFormIncomplete(form) || unchanged || busy}>
            {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {editing ? 'Modifier' : 'Créer'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
