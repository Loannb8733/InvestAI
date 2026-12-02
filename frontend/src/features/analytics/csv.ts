import { csvNumber } from '@/shared/lib/numberFormat'
import { assetClass } from './labels'
import type { AnalyticsData } from './types'

const HEADERS = ['Actif', 'Type', 'Valeur (EUR)', 'Performance %', 'Poids %', 'Volatilité', 'Sharpe', 'Sortino', 'Max Drawdown', 'Rendement J']

function escape(value: string) {
  return /[;"\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value
}

function analyticsCsv(assets: AnalyticsData['assets']) {
  const rows = assets.map((asset) => [
    escape(asset.symbol),
    escape(assetClass(asset.asset_type)),
    csvNumber(asset.current_value),
    csvNumber(asset.gain_loss_percent),
    csvNumber(asset.weight),
    csvNumber(asset.volatility_30d),
    csvNumber(asset.sharpe_ratio),
    csvNumber(asset.sortino_ratio),
    csvNumber(asset.max_drawdown),
    csvNumber(asset.daily_return),
  ])
  return [HEADERS.join(';'), ...rows.map((row) => row.join(';'))].join('\n')
}

export function downloadAnalyticsCsv(assets: AnalyticsData['assets']) {
  const blob = new Blob(['﻿' + analyticsCsv(assets)], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `analyse-portefeuille-${new Date().toISOString().split('T')[0]}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
