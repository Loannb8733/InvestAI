const KILO = 1024
const MEGA = KILO * KILO

export function fileSize(bytes: number) {
  if (bytes < KILO) return '< 1 Ko'
  if (bytes < MEGA) return `${Math.round(bytes / KILO)} Ko`
  return `${(bytes / MEGA).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo`
}
