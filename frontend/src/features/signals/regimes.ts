export const REGIME_LABEL: Record<string, string> = {
  bullish: 'Haussier', bearish: 'Baissier', top: 'Sommet', bottom: 'Creux', neutral: 'Neutre',
}

export const REGIME_BADGE: Record<string, string> = {
  bullish: 'bg-gain/10 text-gain',
  bearish: 'bg-loss/10 text-loss',
  top: 'bg-warning/10 text-warning',
  bottom: 'bg-accent/10 text-accent',
  neutral: 'bg-gray-500/10 text-gray-500',
}

export const BAR_COLOR: Record<string, string> = {
  bullish: 'bg-gain', bearish: 'bg-loss', top: 'bg-warning', bottom: 'bg-accent',
}

export const TEXT_COLOR: Record<string, string> = {
  bullish: 'text-gain', bearish: 'text-loss', top: 'text-warning', bottom: 'text-accent', neutral: 'text-gray-500',
}

export const sortedProbabilities = (probabilities: Record<string, unknown>) =>
  Object.entries(probabilities)
    .filter((entry): entry is [string, number] => typeof entry[1] === 'number')
    .sort(([, a], [, b]) => b - a)
