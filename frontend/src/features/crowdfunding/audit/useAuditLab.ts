import { useCallback, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useDropzone, type FileRejection } from 'react-dropzone'
import { queryKeys } from '@/lib/queryKeys'
import { crowdfundingApi } from '../api'
import type { ProjectAudit } from '../auditTypes'
import { QUIET, useCrowdfundingDashboard } from '../queries'
import type { CrowdfundingProject } from '../types'
import { analyzeErrorMessage, sortFiles } from './fileChecks'

function linkedName(audit: ProjectAudit | null, projects: CrowdfundingProject[]) {
  if (!audit?.project_id) return null
  const p = projects.find((proj) => proj.id === audit.project_id)
  return p ? p.project_name || p.platform : 'un projet de ton portefeuille'
}

export function useAuditLab() {
  const queryClient = useQueryClient()
  const [files, setFiles] = useState<File[]>([])
  const [refused, setRefused] = useState<string[]>([])
  const [currentAudit, setCurrentAudit] = useState<ProjectAudit | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState<string>('')

  const auditsQuery = useQuery<ProjectAudit[]>({
    queryKey: queryKeys.crowdfunding.audits,
    queryFn: crowdfundingApi.audits,
    ...QUIET,
  })

  const dashboardQuery = useCrowdfundingDashboard()
  const projects = dashboardQuery.data?.projects ?? []

  const analyzeMutation = useMutation({
    mutationFn: (selectedFiles: File[]) => crowdfundingApi.analyze(selectedFiles, selectedProjectId || undefined),
    onSuccess: (data) => {
      setCurrentAudit(data)
      setFiles([])
      setRefused([])
      setSelectedProjectId('')
      queryClient.invalidateQueries({ queryKey: queryKeys.crowdfunding.audits })
    },
  })
  const analyzing = analyzeMutation.isPending

  const onDrop = useCallback((accepted: File[], rejections: FileRejection[]) => {
    setFiles((prev) => {
      const { kept, refused: messages } = sortFiles(prev, accepted, rejections)
      setRefused(messages)
      return kept
    })
  }, [])

  const dropzone = useDropzone({ onDrop, accept: { 'application/pdf': ['.pdf'] }, disabled: analyzing })

  return {
    files,
    refused,
    removeFile: (index: number) => setFiles((prev) => prev.filter((_, i) => i !== index)),
    currentAudit,
    setCurrentAudit,
    showHistory,
    toggleHistory: () => setShowHistory(!showHistory),
    selectedProjectId,
    setSelectedProjectId,
    audits: auditsQuery.data,
    auditsLoading: auditsQuery.isPending,
    auditsFailed: auditsQuery.isError && !auditsQuery.data,
    retryAudits: () => auditsQuery.refetch(),
    projects,
    projectsFailed: dashboardQuery.isError && !dashboardQuery.data,
    retryProjects: () => dashboardQuery.refetch(),
    linkedProjectName: linkedName(currentAudit, projects),
    analyze: () => analyzeMutation.mutate(files),
    analyzing,
    analyzeError: analyzeMutation.isError ? analyzeErrorMessage(analyzeMutation.error) : null,
    dropzone,
  }
}
