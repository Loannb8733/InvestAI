import type { Schema } from '@/shared/api/client'

export type DashboardMetrics = Schema<'EnhancedDashboardResponse'>
export type AdvancedMetrics = Schema<'AdvancedMetrics'>
export type RiskMetrics = Schema<'RiskMetrics'>
export type PnLBreakdown = Schema<'PnLBreakdown'>
export type AssetAllocation = Schema<'AssetAllocation'>
export type AllocationSlice = Schema<'AllocationSlice'>
export type Performer = Schema<'Performer'>
export type EarnSummary = Schema<'EarnSummary'>
export type CurrencyExposure = Schema<'CurrencyExposure'>
export type HistoricalPoint = Schema<'HistoricalDataPoint'>
export type RecentTransaction = Schema<'RecentTransaction'>
export type ActiveAlert = Schema<'ActiveAlert'>
export type UpcomingEvent = Schema<'UpcomingEvent'>
export type IndexComparison = Schema<'IndexComparison'>
export type BenchmarkSeries = Schema<'BenchmarkSeries'>
export type Munitions = Schema<'MunitionsResponse'>
export type SmartSummary = Schema<'DashboardSummaryResponse'>
export type TaxSummary = Schema<'TaxSummaryResponse'>
export type AllocationDrift = Schema<'RebalancingDriftResponse'>
export type DriftCategory = Schema<'DriftCategory'>
export type PlatformShare = Schema<'PlatformDistributionItem'>
export type CrowdfundingSummary = Schema<'CrowdfundingDashboardResponse'>
