const CLASS_LABELS: Record<string, string> = {
  L1: 'Blockchains principales',
  L2: 'Réseaux secondaires',
  DeFi: 'DeFi',
  Stable: 'Stablecoins',
  Meme: 'Cryptos mèmes',
  Other: 'Autres',
}

export const classLabel = (category: string) => CLASS_LABELS[category] ?? category

const onePlace = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 } as const
const tenth = new Intl.NumberFormat('fr-FR', onePlace)
const signedTenth = new Intl.NumberFormat('fr-FR', { ...onePlace, signDisplay: 'exceptZero' })
const wholePct = new Intl.NumberFormat('fr-FR', { style: 'percent', maximumFractionDigits: 0 })
const wholeNumber = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 })

export const percent = (value: number) => tenth.format(value / 100)
export const signedPercent = (value: number) => signedTenth.format(value / 100)
export const wholePercent = (value: number) => wholePct.format(value / 100)
export const whole = (value: number) => wholeNumber.format(value)
export const rate = (fraction: number) => tenth.format(fraction)
