import { useState } from 'react'
import { useToast } from '@/hooks/use-toast'
import { failed } from '@/shared/api/notify'
import { saveBlob } from './mutations'
import { useAvailableYears } from './queries'
import { cryptoTaxCard, exportCards, STOCKS_TAX_CARD, type DownloadReport } from './reportCards'
import type { YearsState } from './types'

const NOT_FOUND = 'Ce rapport est introuvable sur le serveur. Réessaie plus tard.'
const TOO_MANY = 'Trop de téléchargements en peu de temps. Réessaie dans une minute.'

function exportMessage(error: unknown) {
  const status = (error as { response?: { status?: number } } | undefined)?.response?.status
  if (status === 404) return NOT_FOUND
  if (status === 429) return TOO_MANY
  return undefined
}

export function useReportExports() {
  const { toast } = useToast()
  const currentYear = new Date().getFullYear()
  const [selectedYearCrypto, setSelectedYearCrypto] = useState<string>(currentYear.toString())
  const [loadingReport, setLoadingReport] = useState<string | null>(null)

  const { data: yearsData, isError, refetch, isFetching } = useAvailableYears()

  const years: YearsState = {
    list: yearsData?.years?.length ? yearsData.years : [currentYear],
    failed: isError,
    retry: () => refetch(),
    retrying: isFetching,
  }

  const handleDownload: DownloadReport = async (reportType, downloadFn, filename) => {
    setLoadingReport(reportType)
    try {
      const blob = await downloadFn()
      saveBlob(blob, filename)
      toast({ title: 'Rapport téléchargé avec succès' })
    } catch (error) {
      const title = reportType.startsWith('tax-') ? 'Déclaration non téléchargée' : 'Téléchargement impossible'
      failed(title, exportMessage)(error)
    } finally {
      setLoadingReport(null)
    }
  }

  return {
    years,
    loadingReport,
    generalCards: exportCards(handleDownload),
    cryptoCard: cryptoTaxCard(handleDownload, [selectedYearCrypto, setSelectedYearCrypto]),
    stocksCard: STOCKS_TAX_CARD,
  }
}
