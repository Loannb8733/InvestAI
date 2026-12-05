import type { Schema } from '@/shared/api/client'

export type Alert = Schema<'AlertResponse'>
export type ConditionInfo = Schema<'AlertConditionInfo'>
export type AlertSummary = Schema<'AlertSummaryResponse'>
export type AlertCreate = Schema<'AlertCreate'>
export type AlertUpdate = Schema<'AlertUpdate'>
