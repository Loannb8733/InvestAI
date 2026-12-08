import { beforeAll, beforeEach, describe, it, expect, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { http } from '@/shared/api/http'
import { createFakeServer, ok } from '@/test/fakeServer'
import { renderWithQuery } from '@/test/render'
import ReportsPage from './ReportsPage'

vi.mock('@/hooks/use-toast', () => {
  const toast = vi.fn()
  return { toast, useToast: () => ({ toast }) }
})

vi.mock('@/features/reports/components/rebalancing/RebalancingTab', () => ({ default: () => null }))
vi.mock('@/features/reports/components/TaxSummaryPanel', () => ({ default: () => null }))
vi.mock('@/features/reports/components/optimizations/OptimizationsTab', () => ({ default: () => null }))

const server = createFakeServer()
const failure = () => ({ status: 500, data: { detail: 'boom' } })

function renderWithProviders() {
  return renderWithQuery(
    <MemoryRouter initialEntries={['/reports?tab=fiscal']}>
      <ReportsPage />
    </MemoryRouter>,
  )
}

beforeAll(() => {
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  server.reset({ 'GET /reports/available-years': ok({ years: [2024, 2025, 2026] }) })
})

describe('ReportsPage — liste des années indisponible (UX-04)', () => {
  it('signale que seule l\'année courante est proposée', async () => {
    server.routes['GET /reports/available-years'] = failure
    renderWithProviders()
    expect(await screen.findAllByText(/seule l'année courante est proposée/i)).not.toHaveLength(0)
  })

  it('propose de réessayer', async () => {
    server.routes['GET /reports/available-years'] = failure
    renderWithProviders()
    expect(await screen.findAllByRole('button', { name: /réessayer/i })).not.toHaveLength(0)
  })

  it('garde la page fonctionnelle : les rapports restent proposés', async () => {
    server.routes['GET /reports/available-years'] = failure
    renderWithProviders()
    await screen.findAllByText(/seule l'année courante est proposée/i)

    expect(screen.getByText('Rapports')).toBeInTheDocument()
    expect(screen.queryByText('Impossible de charger ces données')).not.toBeInTheDocument()
  })

  it('ne signale rien quand le chargement réussit', async () => {
    server.routes['GET /reports/available-years'] = ok({ years: [2024, 2025] })
    renderWithProviders()
    await screen.findByText('Rapports')
    expect(screen.queryByText(/seule l'année courante est proposée/i)).not.toBeInTheDocument()
  })
})
