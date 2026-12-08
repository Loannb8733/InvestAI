import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import EmptyState from '@/components/ui/empty-state'
import QueryErrorState from '@/components/ui/query-error-state'
import { Loader2, FolderOpen } from 'lucide-react'
import { crowdfundingApi } from '../api'
import type { CrowdfundingProject } from '../types'
import { trierEtFiltrer } from './crowdfunding-projets'
import { emptyForm, fromProject, toPayload } from './projectForm'
import { emptyRepaymentForm, toRepaymentPayload } from './repaymentForm'
import { useProjectMutations, type RepaymentRef } from './useProjectMutations'
import ProjectFormDialog from './ProjectFormDialog'
import ProjectFilters from './ProjectFilters'
import ProjectCard from './ProjectCard'
import SentinelPanel from './SentinelPanel'
import RepaymentDialog from './RepaymentDialog'
import ConfirmDeleteDialog from './ConfirmDeleteDialog'

export default function ProjectsTab() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deletingRepayment, setDeletingRepayment] = useState<RepaymentRef | null>(null)
  const [form, setForm] = useState(emptyForm)
  const [files, setFiles] = useState<File[]>([])
  const [uploadingDocs, setUploadingDocs] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [sortBy, setSortBy] = useState<string>('date_desc')
  const [repaymentDialogOpen, setRepaymentDialogOpen] = useState(false)
  const [repaymentProjectId, setRepaymentProjectId] = useState<string | null>(null)
  const [repaymentForm, setRepaymentForm] = useState(emptyRepaymentForm)
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)

  const { data: projects = [], isLoading, error: projectsError, refetch: refetchProjects } = useQuery<CrowdfundingProject[]>({
    queryKey: queryKeys.crowdfunding.list,
    queryFn: crowdfundingApi.list,
  })

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedProjectId) ?? null,
    [projects, selectedProjectId]
  )

  const { createMutation, updateMutation, deleteMutation, createRepaymentMutation, deleteRepaymentMutation } = useProjectMutations({
    files,
    setFiles,
    setUploadingDocs,
    onCreated: () => {
      setDialogOpen(false)
      setForm(emptyForm)
    },
    onUpdated: () => {
      setDialogOpen(false)
      setEditingId(null)
      setForm(emptyForm)
    },
    onDeleted: (id) => {
      setDeletingId(null)
      if (selectedProjectId === id) setSelectedProjectId(null)
    },
    onRepaymentCreated: () => {
      setRepaymentDialogOpen(false)
      setRepaymentProjectId(null)
      setRepaymentForm(emptyRepaymentForm)
    },
    onRepaymentDeleteSettled: () => setDeletingRepayment(null),
  })

  const handleRepaymentSubmit = () => {
    if (!repaymentProjectId) return
    const data = toRepaymentPayload(repaymentForm)
    if (!data) return
    createRepaymentMutation.mutate({ projectId: repaymentProjectId, data })
  }

  const handleSubmit = () => {
    const payload = toPayload(form)
    if (editingId) {
      updateMutation.mutate({ id: editingId, data: payload })
    } else {
      createMutation.mutate(payload)
    }
  }

  const openEdit = (p: CrowdfundingProject) => {
    setEditingId(p.id)
    setForm(fromProject(p))
    setDialogOpen(true)
  }

  const filtered = useMemo(
    () => trierEtFiltrer(projects, statusFilter, sortBy),
    [projects, statusFilter, sortBy],
  )

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-serif font-medium">Mes Projets</h2>
          <p className="text-muted-foreground">
            Gérez vos investissements crowdfunding
          </p>
        </div>
        <ProjectFormDialog
          open={dialogOpen}
          onOpenChange={(open) => {
            setDialogOpen(open)
            if (!open) {
              setEditingId(null)
              setForm(emptyForm)
              setFiles([])
            }
          }}
          editing={!!editingId}
          form={form}
          setForm={setForm}
          files={files}
          setFiles={setFiles}
          busy={isSubmitting || uploadingDocs}
          onSubmit={handleSubmit}
        />
      </div>

      <ProjectFilters
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        sortBy={sortBy}
        onSortByChange={setSortBy}
      />

      {projectsError ? (
        <QueryErrorState
          error={projectsError}
          onRetry={refetchProjects}
          title="Impossible de charger les projets"
        />
      ) : isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState icon={FolderOpen} title="Aucun projet trouvé" />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => {
              const isSelected = selectedProjectId === p.id
              return (
                <ProjectCard
                  key={p.id}
                  project={p}
                  isSelected={isSelected}
                  onToggle={() => setSelectedProjectId(isSelected ? null : p.id)}
                  onAddRepayment={() => {
                    setRepaymentProjectId(p.id)
                    setRepaymentForm(emptyRepaymentForm)
                    setRepaymentDialogOpen(true)
                  }}
                  onEdit={() => openEdit(p)}
                  onDelete={() => setDeletingId(p.id)}
                  onDeleteRepayment={(repaymentId) => setDeletingRepayment({ projectId: p.id, repaymentId })}
                />
              )
            })}
          </div>

          {selectedProject && (selectedProject.schedule?.length ?? 0) > 0 && (
            <SentinelPanel project={selectedProject} onClose={() => setSelectedProjectId(null)} />
          )}
        </>
      )}

      <ConfirmDeleteDialog
        open={!!deletingId}
        onOpenChange={() => setDeletingId(null)}
        title="Supprimer ce projet ?"
        description={
          <>
            Cette action est irréversible. Le projet sera définitivement supprimé
            de votre portefeuille.
          </>
        }
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
      />

      <ConfirmDeleteDialog
        open={!!deletingRepayment}
        onOpenChange={(open) => !open && setDeletingRepayment(null)}
        title="Supprimer ce versement ?"
        description={
          <>
            Le versement sera retiré de l'historique et le total reçu du projet sera
            recalculé. Cette action est irréversible.
          </>
        }
        onConfirm={() => deletingRepayment && deleteRepaymentMutation.mutate(deletingRepayment)}
      />

      <RepaymentDialog
        open={repaymentDialogOpen}
        onOpenChange={(open) => {
          setRepaymentDialogOpen(open)
          if (!open) {
            setRepaymentProjectId(null)
            setRepaymentForm(emptyRepaymentForm)
          }
        }}
        project={projects?.find((p) => p.id === repaymentProjectId)}
        form={repaymentForm}
        setForm={setRepaymentForm}
        pending={createRepaymentMutation.isPending}
        onSubmit={handleRepaymentSubmit}
      />
    </div>
  )
}
