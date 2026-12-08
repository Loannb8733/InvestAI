import { apiClient, type Schema } from '@/shared/api/client'
import type { ProjectAudit } from './auditTypes'
import type {
  CashflowMonth,
  CrowdfundingDashboard,
  CrowdfundingPerformanceItem,
  CrowdfundingProject,
  CrowdfundingTaxReport,
  StressTestResult,
} from './types'

const UPLOAD_TIMEOUT = 120000

function filesForm(files: File[], projectId?: string) {
  const form = new FormData()
  files.forEach((file) => form.append('files', file))
  if (projectId) form.append('project_id', projectId)
  return form
}

export const crowdfundingApi = {
  list: () => apiClient.get('/crowdfunding') as Promise<CrowdfundingProject[]>,
  create: (body: Schema<'CrowdfundingProjectCreate'>) =>
    apiClient.post('/crowdfunding', { body }) as Promise<CrowdfundingProject>,
  update: (id: string, body: Schema<'CrowdfundingProjectUpdate'>) =>
    apiClient.patch('/crowdfunding/{project_id}', { path: { project_id: id }, body }) as Promise<CrowdfundingProject>,
  delete: (id: string) => apiClient.delete('/crowdfunding/{project_id}', { path: { project_id: id } }),
  dashboard: () => apiClient.get('/crowdfunding/dashboard') as Promise<CrowdfundingDashboard>,
  performance: async () => {
    const response = await apiClient.get('/crowdfunding/performance')
    return { ...response, projects: response.projects as unknown as CrowdfundingPerformanceItem[] }
  },
  taxReport: (year: number) =>
    apiClient.get('/crowdfunding/tax-report', { query: { year } }) as Promise<CrowdfundingTaxReport>,
  cashflowSchedule: () => apiClient.get('/crowdfunding/cashflow-schedule') as Promise<CashflowMonth[]>,
  syncCalendar: () => apiClient.post('/crowdfunding/sync-calendar'),
  analyze: (files: File[], projectId?: string) =>
    apiClient.upload('/crowdfunding/analyze', filesForm(files, projectId), {
      timeout: UPLOAD_TIMEOUT,
    }) as Promise<ProjectAudit>,
  audits: () => apiClient.get('/crowdfunding/audits') as Promise<ProjectAudit[]>,
  uploadDocuments: (projectId: string, files: File[]) =>
    apiClient.upload('/crowdfunding/{project_id}/documents', filesForm(files), {
      path: { project_id: projectId },
      timeout: UPLOAD_TIMEOUT,
    }),
  downloadDocument: (docId: string) =>
    apiClient.download.get('/crowdfunding/documents/{doc_id}/download', { path: { doc_id: docId } }),
  createRepayment: (projectId: string, body: Schema<'RepaymentCreate'>) =>
    apiClient.post('/crowdfunding/{project_id}/repayments', { path: { project_id: projectId }, body }),
  deleteRepayment: (projectId: string, repaymentId: string) =>
    apiClient.delete('/crowdfunding/{project_id}/repayments/{repayment_id}', {
      path: { project_id: projectId, repayment_id: repaymentId },
    }),
  stressTest: (projectId: string, delayMonths: number) =>
    apiClient.get('/crowdfunding/{project_id}/stress-test', {
      path: { project_id: projectId },
      query: { delay_months: delayMonths },
    }) as Promise<StressTestResult>,
}
