import { useCallback, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useDropzone } from 'react-dropzone'
import { queryKeys } from '@/lib/queryKeys'
import { crowdfundingApi } from '../api'
import type { ProjectAudit } from '../auditTypes'
import { useCrowdfundingDashboard } from '../queries'
import type { CrowdfundingProject } from '../types'

function errorMessage(error: unknown): string {
  const err = error as { response?: { data?: { detail?: string }; status?: number } }
  const detail = err?.response?.data?.detail
  if (detail) return detail
  if (err?.response?.status === 503) return 'Service IA indisponible — clé API Anthropic non configurée'
  return 'Analyse échouée — veuillez réessayer'
}

function linkedName(audit: ProjectAudit | null, projects: CrowdfundingProject[]) {
  if (!audit?.project_id) return null
  const p = projects.find((proj) => proj.id === audit.project_id)
  return p ? p.project_name || p.platform : null
}

export function useAuditLab() {
  const [files, setFiles] = useState<File[]>([])
  const [currentAudit, setCurrentAudit] = useState<ProjectAudit | null>(null)
  const [showHistory, setShowHistory] = useState(false)
  const [selectedProjectId, setSelectedProjectId] = useState<string>('')

  const { data: audits } = useQuery<ProjectAudit[]>({
    queryKey: queryKeys.crowdfunding.audits,
    queryFn: crowdfundingApi.audits,
  })

  const { data: dashboard } = useCrowdfundingDashboard()
  const projects = dashboard?.projects ?? []

  const analyzeMutation = useMutation({
    mutationFn: (selectedFiles: File[]) => crowdfundingApi.analyze(selectedFiles, selectedProjectId || undefined),
    onSuccess: (data) => {
      setCurrentAudit(data)
      setFiles([])
      setSelectedProjectId('')
    },
  })

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setFiles((prev) => [...prev, ...acceptedFiles].slice(0, 5))
  }, [])

  const dropzone = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 5,
    maxSize: 10 * 1024 * 1024,
  })

  return {
    files,
    removeFile: (index: number) => setFiles((prev) => prev.filter((_, i) => i !== index)),
    currentAudit,
    setCurrentAudit,
    showHistory,
    toggleHistory: () => setShowHistory(!showHistory),
    selectedProjectId,
    setSelectedProjectId,
    audits,
    projects,
    linkedProjectName: linkedName(currentAudit, projects),
    analyze: () => analyzeMutation.mutate(files),
    analyzing: analyzeMutation.isPending,
    analyzeError: analyzeMutation.isError ? errorMessage(analyzeMutation.error) : null,
    dropzone,
  }
}
