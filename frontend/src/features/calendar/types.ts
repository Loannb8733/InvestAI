import type { Schema } from '@/shared/api/client'

export type CalendarEvent = Schema<'EventResponse'>
export type EventTypeInfo = Schema<'EventTypeInfo'>
export type EventTypeCode = Schema<'EventType'>
export type EventCreate = Schema<'EventCreate'>
export type MarketEvent = Schema<'MarketEventResponse'>
export type CalendarSummary = Schema<'CalendarSummaryResponse'>
export type PassiveIncome = Schema<'PassiveIncomeResponse'>
export type EventUpdate = Schema<'EventUpdate'>
