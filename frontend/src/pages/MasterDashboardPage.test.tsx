import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import MasterDashboardPage from './MasterDashboardPage'
import { http } from '@/shared/api/http'
import { CROWDFUNDING_EMPTY } from '@/test/homeFixtures'
import { createFakeServer, ok } from '@/test/fakeServer'
import { renderWithQuery } from '@/test/render'

vi.mock('@/hooks/use-toast', () => ({ toast: vi.fn(), useToast: () => ({ toast: vi.fn() }) }))

const server = createFakeServer()

beforeAll(() => {
  http.defaults.adapter = server.adapter
})

beforeEach(() => {
  server.reset({
    'GET /dashboard': () => ({ status: 500, data: { detail: 'network down' } }),
    'GET /crowdfunding/dashboard': ok(CROWDFUNDING_EMPTY),
    'GET /crowdfunding/audits': ok([]),
  })
})

describe('MasterDashboardPage — metrics error state', () => {
  it('shows an explicit error + retry instead of a silent €0 net worth', async () => {
    renderWithQuery(
      <MemoryRouter>
        <MasterDashboardPage />
      </MemoryRouter>,
    )

    expect(await screen.findByText(/Impossible de charger votre patrimoine/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Réessayer/i })).toBeInTheDocument()
  })
})
