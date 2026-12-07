import { http as api } from '@/shared/api/http'

// Dashboard API
export const dashboardApi = {
  getMetrics: async (days: number = 30) => {
    const response = await api.get('/dashboard', { params: { days } })
    return response.data
  },
}

const ANALYTICS_TIMEOUT = 120000 // 2 minutes — historical data fetches are slow

// Insights API
export const insightsApi = {
  getFees: async () => {
    const response = await api.get('/insights/fees', { timeout: ANALYTICS_TIMEOUT })
    return response.data
  },

  getTaxLossHarvesting: async () => {
    const response = await api.get('/insights/tax-loss-harvesting', { timeout: ANALYTICS_TIMEOUT })
    return response.data
  },

  getPassiveIncome: async (year?: number) => {
    const response = await api.get('/insights/passive-income', { params: year ? { year } : {}, timeout: ANALYTICS_TIMEOUT })
    return response.data
  },

  backtestDca: async (symbol: string, assetType: string, monthlyAmount: number, startYear: number, startMonth: number = 1) => {
    const response = await api.get('/insights/backtest-dca', {
      params: { symbol, asset_type: assetType, monthly_amount: monthlyAmount, start_year: startYear, start_month: startMonth },
      timeout: ANALYTICS_TIMEOUT,
    })
    return response.data
  },
}

// Reports API
export interface TaxSummary {
  year: number
  nb_cessions: number
  total_cessions: number
  total_plus_values: number
  total_moins_values: number
  net_plus_value: number
  flat_tax_30: number
  ir_12_8: number
  ps_17_2: number
}

export const reportsApi = {
  getAvailableYears: async () => {
    const response = await api.get('/reports/available-years')
    return response.data
  },

  /** Synthèse fiscale 2086 de l'année (vraie base imposable FR, JSON). */
  getTaxSummary: async (year: number): Promise<TaxSummary> => {
    const response = await api.get(`/reports/tax/${year}/summary`)
    return response.data
  },

  downloadPerformancePDF: async () => {
    const response = await api.get('/reports/performance/pdf', {
      responseType: 'blob',
    })
    return response.data
  },

  downloadPerformanceExcel: async () => {
    const response = await api.get('/reports/performance/excel', {
      responseType: 'blob',
    })
    return response.data
  },

  downloadTaxPDF: async (year: number) => {
    const response = await api.get(`/reports/tax/${year}/pdf`, {
      responseType: 'blob',
    })
    return response.data
  },

  downloadTaxExcel: async (year: number) => {
    const response = await api.get(`/reports/tax/${year}/excel`, {
      responseType: 'blob',
    })
    return response.data
  },

  downloadStockTaxPDF: async (year: number) => {
    const response = await api.get(`/reports/tax/securities/${year}/pdf`, {
      responseType: 'blob',
    })
    return response.data
  },

  downloadStockTaxExcel: async (year: number) => {
    const response = await api.get(`/reports/tax/securities/${year}/excel`, {
      responseType: 'blob',
    })
    return response.data
  },

  downloadTransactionsPDF: async (year?: number) => {
    const params = year ? { year } : {}
    const response = await api.get('/reports/transactions/pdf', {
      params,
      responseType: 'blob',
    })
    return response.data
  },

  downloadTransactionsExcel: async (year?: number) => {
    const params = year ? { year } : {}
    const response = await api.get('/reports/transactions/excel', {
      params,
      responseType: 'blob',
    })
    return response.data
  },

  downloadTransactionsCSV: async (year?: number) => {
    const params = year ? { year } : {}
    const response = await api.get('/reports/transactions/csv', {
      params,
      responseType: 'blob',
    })
    return response.data
  },

  getRebalancingReport: async (targetAllocations: Record<string, number>) => {
    const response = await api.post('/reports/rebalancing', {
      target_allocations: targetAllocations,
    })
    return response.data
  },

  /** Allocation cible persistée (null si jamais définie). */
  getRebalancingTargets: async (): Promise<{ targets: Record<string, number> | null }> => {
    const response = await api.get('/reports/rebalancing/targets')
    return response.data
  },

  saveRebalancingTargets: async (targetAllocations: Record<string, number>) => {
    const response = await api.put('/reports/rebalancing/targets', {
      target_allocations: targetAllocations,
    })
    return response.data
  },

  downloadRebalancingPDF: async (targetAllocations: Record<string, number>) => {
    const response = await api.post('/reports/rebalancing/pdf', {
      target_allocations: targetAllocations,
    }, {
      responseType: 'blob',
    })
    return response.data
  },
}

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
