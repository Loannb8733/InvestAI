import { apiClient, type Schema } from '@/shared/api/client'
import { SILENT } from '@/shared/api/notify'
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
  list: () => apiClient.get('/crowdfunding', SILENT) as Promise<CrowdfundingProject[]>,
  create: (body: Schema<'CrowdfundingProjectCreate'>) =>
    apiClient.post('/crowdfunding', { body, ...SILENT }) as Promise<CrowdfundingProject>,
  update: (id: string, body: Schema<'CrowdfundingProjectUpdate'>) =>
    apiClient.patch('/crowdfunding/{project_id}', { path: { project_id: id }, body, ...SILENT }) as Promise<CrowdfundingProject>,
  delete: (id: string) => apiClient.delete('/crowdfunding/{project_id}', { path: { project_id: id }, ...SILENT }),
  dashboard: () => apiClient.get('/crowdfunding/dashboard', SILENT) as Promise<CrowdfundingDashboard>,
  performance: async () => {
    const response = await apiClient.get('/crowdfunding/performance', SILENT)
    return { ...response, projects: response.projects as unknown as CrowdfundingPerformanceItem[] }
  },
  taxReport: (year: number) =>
    apiClient.get('/crowdfunding/tax-report', { query: { year }, ...SILENT }) as Promise<CrowdfundingTaxReport>,
  cashflowSchedule: () => apiClient.get('/crowdfunding/cashflow-schedule', SILENT) as Promise<CashflowMonth[]>,
  syncCalendar: () => apiClient.post('/crowdfunding/sync-calendar', SILENT) as Promise<{ synced_events?: number }>,
  analyze: (files: File[], projectId?: string) =>
    apiClient.upload('/crowdfunding/analyze', filesForm(files, projectId), {
      timeout: UPLOAD_TIMEOUT,
      ...SILENT,
    }) as Promise<ProjectAudit>,
  audits: () => apiClient.get('/crowdfunding/audits', SILENT) as Promise<ProjectAudit[]>,
  uploadDocuments: (projectId: string, files: File[]) =>
    apiClient.upload('/crowdfunding/{project_id}/documents', filesForm(files), {
      path: { project_id: projectId },
      timeout: UPLOAD_TIMEOUT,
      ...SILENT,
    }),
  downloadDocument: (docId: string) =>
    apiClient.download.get('/crowdfunding/documents/{doc_id}/download', { path: { doc_id: docId }, ...SILENT }),
  createRepayment: (projectId: string, body: Schema<'RepaymentCreate'>) =>
    apiClient.post('/crowdfunding/{project_id}/repayments', { path: { project_id: projectId }, body, ...SILENT }),
  deleteRepayment: (projectId: string, repaymentId: string) =>
    apiClient.delete('/crowdfunding/{project_id}/repayments/{repayment_id}', {
      path: { project_id: projectId, repayment_id: repaymentId },
      ...SILENT,
    }),
  stressTest: (projectId: string, delayMonths: number) =>
    apiClient.get('/crowdfunding/{project_id}/stress-test', {
      path: { project_id: projectId },
      query: { delay_months: delayMonths },
      ...SILENT,
    }) as Promise<StressTestResult>,
}
