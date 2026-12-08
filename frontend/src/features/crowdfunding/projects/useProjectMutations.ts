import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Schema } from '@/shared/api/client'
import { queryKeys } from '@/lib/queryKeys'
import { useToast } from '@/hooks/use-toast'
import { crowdfundingApi } from '../api'
import type { CrowdfundingProject } from '../types'
import type { ProjectPayload } from './projectForm'

interface MutationCallbacks {
  files: File[]
  setFiles: (files: File[]) => void
  setUploadingDocs: (uploading: boolean) => void
  onCreated: () => void
  onUpdated: () => void
  onDeleted: (id: string) => void
  onRepaymentCreated: () => void
  onRepaymentDeleteSettled: () => void
}

export interface RepaymentRef {
  projectId: string
  repaymentId: string
}

export function useProjectMutations(ui: MutationCallbacks) {
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.crowdfunding.all })
  }

  const uploadFiles = async (projectId: string) => {
    if (ui.files.length === 0) return
    ui.setUploadingDocs(true)
    try {
      await crowdfundingApi.uploadDocuments(projectId, ui.files)
      toast({ title: `${ui.files.length} document(s) uploadé(s) — audit lancé` })
    } catch {
      toast({ title: 'Erreur lors de l\'upload des documents', variant: 'destructive' })
    } finally {
      ui.setUploadingDocs(false)
      ui.setFiles([])
    }
  }

  const createMutation = useMutation({
    mutationFn: (data: ProjectPayload) => crowdfundingApi.create(data),
    onSuccess: async (project: CrowdfundingProject) => {
      await uploadFiles(project.id)
      invalidate()
      ui.onCreated()
      toast({ title: 'Projet créé' })
    },
    onError: () => toast({ title: 'Erreur lors de la création', variant: 'destructive' }),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProjectPayload }) => crowdfundingApi.update(id, data),
    onSuccess: async (_: unknown, variables: { id: string; data: ProjectPayload }) => {
      await uploadFiles(variables.id)
      invalidate()
      ui.onUpdated()
      toast({ title: 'Projet mis à jour' })
    },
    onError: () => toast({ title: 'Erreur lors de la mise à jour', variant: 'destructive' }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => crowdfundingApi.delete(id),
    onSuccess: (_, id) => {
      invalidate()
      ui.onDeleted(id)
      toast({ title: 'Projet supprimé' })
    },
    onError: () => toast({ title: 'Erreur lors de la suppression', variant: 'destructive' }),
  })

  const createRepaymentMutation = useMutation({
    mutationFn: ({ projectId, data }: { projectId: string; data: Schema<'RepaymentCreate'> }) =>
      crowdfundingApi.createRepayment(projectId, data),
    onSuccess: () => {
      invalidate()
      ui.onRepaymentCreated()
      toast({ title: 'Versement enregistré' })
    },
    onError: () => toast({ title: 'Erreur lors de l\'enregistrement', variant: 'destructive' }),
  })

  const deleteRepaymentMutation = useMutation({
    mutationFn: ({ projectId, repaymentId }: RepaymentRef) => crowdfundingApi.deleteRepayment(projectId, repaymentId),
    onSuccess: () => {
      invalidate()
      ui.onRepaymentDeleteSettled()
      toast({ title: 'Versement supprimé' })
    },
    onError: () => {
      ui.onRepaymentDeleteSettled()
      toast({ title: 'Erreur lors de la suppression', variant: 'destructive' })
    },
  })

  return { createMutation, updateMutation, deleteMutation, createRepaymentMutation, deleteRepaymentMutation }
}
