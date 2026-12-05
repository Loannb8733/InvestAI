import { formatCurrency } from '@/lib/utils'

export default function EventAmount({ amount, currency }: { amount: number; currency: string }) {
  return (
    <>
      {amount > 0 && '+'}
      {formatCurrency(amount, currency)}
    </>
  )
}
