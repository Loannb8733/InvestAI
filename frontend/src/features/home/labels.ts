export const PERIOD_OPTIONS = [
  { label: '24h', value: 1 },
  { label: '7j', value: 7 },
  { label: '30j', value: 30 },
  { label: '90j', value: 90 },
  { label: '1 an', value: 365 },
  { label: 'Tout', value: 0 },
]

export const PERIOD_NARRATIVE: Record<number, string> = {
  1: 'Sur les dernières 24 heures',
  7: 'Sur les 7 derniers jours',
  30: 'Sur les 30 derniers jours',
  90: 'Sur les 90 derniers jours',
  365: 'Sur la dernière année',
  0: 'Depuis le début',
}

export const ALERT_PHRASES: Record<string, string> = {
  price_above: 'au-dessus de',
  price_below: 'en dessous de',
  percent_change_up: 'en hausse de',
  percent_change_down: 'en baisse de',
  portfolio_value_above: 'portefeuille au-dessus de',
  portfolio_value_below: 'portefeuille en dessous de',
}

export const STATUS = {
  crowdfunding: 'Poche crowdfunding indisponible pour le moment : patrimoine affiché sans le crowdfunding.',
  audits: 'Audits indisponibles pour le moment : signaux d’alerte non vérifiés.',
  stale: 'Actualisation impossible pour le moment : les chiffres affichés peuvent dater.',
}
