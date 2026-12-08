export const formatPercent = (n: number) => `${n.toFixed(2).replace('.', ',')} %`

export const formatGapPts = (gap: number) => {
  const abs = Math.abs(gap)
  const sign = gap >= 0 ? '+' : '−'
  const unit = abs >= 2 ? 'pts' : 'pt'
  return `${sign}${abs.toFixed(1).replace('.', ',')} ${unit}`
}

export const gapColorClass = (gap: number) =>
  gap >= 0 ? 'text-gain' : gap >= -2 ? 'text-warning' : 'text-loss'
