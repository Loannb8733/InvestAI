import { useState } from 'react'
import type { AxiosError } from 'axios'
import { useToast } from '@/hooks/use-toast'
import { saveBlob } from './mutations'
import { useAvailableYears } from './queries'
import { cryptoTaxCard, exportCards, stocksTaxCard, type DownloadReport } from './reportCards'
import type { YearsState } from './types'

export function useReportExports() {
  const { toast } = useToast()
  const [selectedYearCrypto, setSelectedYearCrypto] = useState<string>(new Date().getFullYear().toString())
  const [selectedYearStocks, setSelectedYearStocks] = useState<string>(new Date().getFullYear().toString())
  const [loadingReport, setLoadingReport] = useState<string | null>(null)

  const { data: yearsData, isError, refetch, isFetching } = useAvailableYears()

  const years: YearsState = {
    list: yearsData?.years || [new Date().getFullYear()],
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
      const status = (error as AxiosError)?.response?.status
      if (status === 501) {
        toast({
          title: 'Fonctionnalité non disponible',
          description: 'Ce rapport est en cours de développement.',
          variant: 'destructive',
        })
      } else {
        toast({
          title: 'Erreur lors du téléchargement',
          variant: 'destructive',
        })
      }
    } finally {
      setLoadingReport(null)
    }
  }

  return {
    years,
    loadingReport,
    generalCards: exportCards(handleDownload),
    cryptoCard: cryptoTaxCard(handleDownload, [selectedYearCrypto, setSelectedYearCrypto]),
    stocksCard: stocksTaxCard(handleDownload, [selectedYearStocks, setSelectedYearStocks]),
  }
}
