import { formatCurrency } from '@/lib/utils'
import { useAuthStore } from '@/stores/authStore'

export function useMoney() {
  const currency = useAuthStore((s) => s.user?.preferredCurrency || 'EUR')
  return { currency, money: (value: number | null | undefined) => formatCurrency(value, currency) }
}
