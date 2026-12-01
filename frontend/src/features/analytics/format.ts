type Style = 'decimal' | 'percent'

const formatters = new Map<string, Intl.NumberFormat>()

function formatter(style: Style, digits: number, signed: boolean) {
  const key = `${style}:${digits}:${signed}`
  let cached = formatters.get(key)
  if (!cached) {
    cached = new Intl.NumberFormat('fr-FR', {
      style,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      signDisplay: signed ? 'exceptZero' : 'auto',
    })
    formatters.set(key, cached)
  }
  return cached
}

const usable = (value: number | null | undefined): value is number => value != null && Number.isFinite(value)

export const decimal = (value: number | null | undefined, digits = 2, signed = false) =>
  usable(value) ? formatter('decimal', digits, signed).format(value) : '—'

export const percent = (value: number | null | undefined, digits = 1, signed = false) =>
  usable(value) ? formatter('percent', digits, signed).format(value / 100) : '—'

export const csvNumber = (value: number | null | undefined) => (usable(value) ? value.toFixed(2).replace('.', ',') : '')
