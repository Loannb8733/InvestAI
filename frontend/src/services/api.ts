import { http as api } from '@/shared/api/http'

// Notifications API
export const notificationsApi = {
  list: async (unreadOnly: boolean = false, limit: number = 50) => {
    const response = await api.get('/notifications', { params: { unread_only: unreadOnly, limit } })
    return response.data
  },

  getUnreadCount: async () => {
    const response = await api.get('/notifications/count')
    return response.data
  },

  markAsRead: async (id: string) => {
    const response = await api.post(`/notifications/${id}/read`)
    return response.data
  },

  markAllAsRead: async () => {
    const response = await api.post('/notifications/read-all')
    return response.data
  },

}

export const crowdfundingApi = {
  list: async () => {
    const response = await api.get('/crowdfunding')
    return response.data
  },

  create: async (data: Record<string, unknown>) => {
    const response = await api.post('/crowdfunding', data)
    return response.data
  },

  get: async (id: string) => {
    const response = await api.get(`/crowdfunding/${id}`)
    return response.data
  },

  update: async (id: string, data: Record<string, unknown>) => {
    const response = await api.patch(`/crowdfunding/${id}`, data)
    return response.data
  },

  delete: async (id: string) => {
    await api.delete(`/crowdfunding/${id}`)
  },

  getDashboard: async () => {
    const response = await api.get('/crowdfunding/dashboard')
    return response.data
  },

  getPerformance: async () => {
    const response = await api.get('/crowdfunding/performance')
    return response.data
  },

  /** Rapport fiscal annuel : intérêts bruts / retenues à la source par plateforme, à réconcilier avec les IFU (formulaire 2561). */
  getTaxReport: async (year?: number) => {
    const response = await api.get('/crowdfunding/tax-report', {
      params: year !== undefined ? { year } : undefined,
    })
    return response.data
  },

  /** Échéancier consolidé : cash-flows attendus par mois (nets d'impôt) sur 24 mois. */
  getCashflowSchedule: async () => {
    const response = await api.get('/crowdfunding/cashflow-schedule')
    return response.data
  },

  syncCalendar: async () => {
    const response = await api.post('/crowdfunding/sync-calendar')
    return response.data
  },

  analyzeDocuments: async (files: File[], projectId?: string) => {
    const formData = new FormData()
    files.forEach((f) => formData.append('files', f))
    if (projectId) formData.append('project_id', projectId)
    const response = await api.post('/crowdfunding/analyze', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    })
    return response.data
  },

  listAudits: async () => {
    const response = await api.get('/crowdfunding/audits')
    return response.data
  },

  uploadDocuments: async (projectId: string, files: File[]) => {
    const formData = new FormData()
    files.forEach((f) => formData.append('files', f))
    const response = await api.post(`/crowdfunding/${projectId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      timeout: 120000,
    })
    return response.data
  },

  downloadDocument: async (docId: string) => {
    const response = await api.get(`/crowdfunding/documents/${docId}/download`, {
      responseType: 'blob',
    })
    return response.data
  },

  createRepayment: async (projectId: string, data: {
    payment_date: string
    amount: number
    payment_type: 'interest' | 'capital' | 'both'
    interest_amount?: number
    capital_amount?: number
    tax_amount?: number
    notes?: string
  }) => {
    const response = await api.post(`/crowdfunding/${projectId}/repayments`, data)
    return response.data
  },

  deleteRepayment: async (projectId: string, repaymentId: string) => {
    await api.delete(`/crowdfunding/${projectId}/repayments/${repaymentId}`)
  },

  getStressTest: async (projectId: string, delayMonths: number) => {
    const response = await api.get(`/crowdfunding/${projectId}/stress-test`, {
      params: { delay_months: delayMonths },
    })
    return response.data
  },
}
