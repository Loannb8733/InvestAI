import type { Schema } from '@/shared/api/client'

export type HomeMetrics = Schema<'EnhancedDashboardResponse'>
export type HomeCrowdfunding = Schema<'CrowdfundingDashboardResponse'>
export type HomeAudit = Schema<'ProjectAuditResponse'>
export type AllocationSlice = Schema<'AllocationSlice'>

export interface Change {
  amount: number
  percent: number
}

export interface AttentionItem {
  type: 'alert' | 'event' | 'redflag'
  title: string
  detail: string
}
