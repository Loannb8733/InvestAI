import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Schema } from '@/shared/api/client'
import { failed } from '@/shared/api/notify'
import { queryKeys } from '@/lib/queryKeys'
import { counted } from '@/lib/utils'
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
  onRepaymentDeleted: () => void
}

export interface RepaymentRef {
  projectId: string
  repaymentId: string
}

type ProjectUpdate = Schema<'CrowdfundingProjectUpdate'>

const NOT_SENT = 'mais les documents n\'ont pas été envoyés. Réessaie depuis la fiche du projet.'

export function useProjectMutations(ui: MutationCallbacks) {
  const { toast } = useToast()
  const queryClient = useQueryClient()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.crowdfunding.all })
  }

  const uploadFiles = async (projectId: string) => {
    if (ui.files.length === 0) return true
    ui.setUploadingDocs(true)
    try {
      await crowdfundingApi.uploadDocuments(projectId, ui.files)
      const sent = counted(ui.files.length, 'document envoyé', 'documents envoyés')
      toast({ title: `${sent}, audit lancé` })
      return true
    } catch {
      return false
    } finally {
      ui.setUploadingDocs(false)
      ui.setFiles([])
    }
  }

  const createMutation = useMutation({
    mutationFn: (data: ProjectPayload) => crowdfundingApi.create(data),
    onSuccess: async (project: CrowdfundingProject) => {
      const uploaded = await uploadFiles(project.id)
      invalidate()
      ui.onCreated()
      toast(uploaded ? { title: 'Projet créé' } : { title: `Projet créé, ${NOT_SENT}`, variant: 'destructive' })
    },
    onError: failed('Création impossible'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: ProjectUpdate }) => crowdfundingApi.update(id, data),
    onSuccess: async (_: unknown, variables: { id: string; data: ProjectUpdate }) => {
      const uploaded = await uploadFiles(variables.id)
      invalidate()
      ui.onUpdated()
      toast(uploaded ? { title: 'Projet mis à jour' } : { title: `Projet mis à jour, ${NOT_SENT}`, variant: 'destructive' })
    },
    onError: failed('Modification impossible'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => crowdfundingApi.delete(id),
    onSuccess: (_, id) => {
      invalidate()
      ui.onDeleted(id)
      toast({ title: 'Projet supprimé' })
    },
    onError: failed('Suppression impossible'),
  })

  const createRepaymentMutation = useMutation({
    mutationFn: ({ projectId, data }: { projectId: string; data: Schema<'RepaymentCreate'> }) =>
      crowdfundingApi.createRepayment(projectId, data),
    onSuccess: () => {
      invalidate()
      ui.onRepaymentCreated()
      toast({ title: 'Versement enregistré' })
    },
    onError: failed('Enregistrement impossible'),
  })

  const deleteRepaymentMutation = useMutation({
    mutationFn: ({ projectId, repaymentId }: RepaymentRef) => crowdfundingApi.deleteRepayment(projectId, repaymentId),
    onSuccess: () => {
      invalidate()
      ui.onRepaymentDeleted()
      toast({ title: 'Versement supprimé' })
    },
    onError: failed('Suppression impossible'),
  })

  return { createMutation, updateMutation, deleteMutation, createRepaymentMutation, deleteRepaymentMutation }
}
