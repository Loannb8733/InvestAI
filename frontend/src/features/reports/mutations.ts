import { apiClient } from '@/shared/api/client'
import type { Allocations, RebalancingData } from './types'

export const reportFiles = {
  performancePdf: () => apiClient.download.get('/reports/performance/pdf'),
  performanceExcel: () => apiClient.download.get('/reports/performance/excel'),
  transactionsPdf: () => apiClient.download.get('/reports/transactions/pdf'),
  transactionsExcel: () => apiClient.download.get('/reports/transactions/excel'),
  transactionsCsv: () => apiClient.download.get('/reports/transactions/csv'),
  cryptoTaxPdf: (year: number) => apiClient.download.get('/reports/tax/{year}/pdf', { path: { year } }),
  cryptoTaxExcel: (year: number) => apiClient.download.get('/reports/tax/{year}/excel', { path: { year } }),
  stocksTaxPdf: (year: number) => apiClient.download.get('/reports/tax/securities/{year}/pdf', { path: { year } }),
  stocksTaxExcel: (year: number) => apiClient.download.get('/reports/tax/securities/{year}/excel', { path: { year } }),
}

export const rebalancing = {
  compute: (target_allocations: Allocations) =>
    apiClient.post('/reports/rebalancing', { body: { target_allocations } }) as Promise<RebalancingData>,
  saveTargets: (target_allocations: Allocations) =>
    apiClient.put('/reports/rebalancing/targets', { body: { target_allocations } }),
  exportPdf: (target_allocations: Allocations) =>
    apiClient.download.post('/reports/rebalancing/pdf', { body: { target_allocations } }),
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

export const today = () => new Date().toISOString().split('T')[0]
