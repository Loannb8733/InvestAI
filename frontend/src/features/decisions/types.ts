import type { Schema } from '@/shared/api/client'

export type PlannedOrder = Schema<'PlannedOrderResponse'>
export type Strategy = Schema<'StrategyResponse'>
export type StrategyAction = Schema<'StrategyActionResponse'>
export type StrategyCreate = Schema<'StrategyCreate'>
export type StrategyPerformance = Schema<'StrategyPerformanceResponse'>
export type Simulation = Schema<'StrategySimulationResponse'>
export type SimulationBacktest = Schema<'BacktestResult'>
export type TemplateParams = Schema<'SimulationRequest'>['params']
export type PlannedOrderStatus = 'executed' | 'cancelled'
export type ActionDecision = 'EXECUTED' | 'SKIPPED'
