import { apiClient } from '@/shared/api/client'
import { SILENT } from '@/shared/api/notify'
import type { Allocations, RebalancingData } from './types'

export const reportFiles = {
  performancePdf: () => apiClient.download.get('/reports/performance/pdf', SILENT),
  performanceExcel: () => apiClient.download.get('/reports/performance/excel', SILENT),
  transactionsPdf: () => apiClient.download.get('/reports/transactions/pdf', SILENT),
  transactionsExcel: () => apiClient.download.get('/reports/transactions/excel', SILENT),
  transactionsCsv: () => apiClient.download.get('/reports/transactions/csv', SILENT),
  cryptoTaxPdf: (year: number) => apiClient.download.get('/reports/tax/{year}/pdf', { path: { year }, ...SILENT }),
  cryptoTaxExcel: (year: number) => apiClient.download.get('/reports/tax/{year}/excel', { path: { year }, ...SILENT }),
}

export const rebalancing = {
  compute: (target_allocations: Allocations) =>
    apiClient.post('/reports/rebalancing', { body: { target_allocations }, ...SILENT }) as Promise<RebalancingData>,
  saveTargets: (target_allocations: Allocations) =>
    apiClient.put('/reports/rebalancing/targets', { body: { target_allocations }, ...SILENT }),
  exportPdf: (target_allocations: Allocations) =>
    apiClient.download.post('/reports/rebalancing/pdf', { body: { target_allocations }, ...SILENT }),
}

export function saveBlob(blob: Blob, filename: string) {
  const url = window.URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  window.URL.revokeObjectURL(url)
  document.body.removeChild(a)
}

const pad = (n: number) => String(n).padStart(2, '0')

export function today() {
  const now = new Date()
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
