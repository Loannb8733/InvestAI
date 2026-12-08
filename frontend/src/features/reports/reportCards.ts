import { BarChart3, Bitcoin, Calendar, Download, FileSpreadsheet, FileText, TrendingUp } from 'lucide-react'
import { reportFiles, today } from './mutations'
import type { ReportCard } from './types'

export type DownloadReport = (reportType: string, downloadFn: () => Promise<Blob>, filename: string) => void

type YearChoice = [string, (year: string) => void]

export function exportCards(download: DownloadReport): ReportCard[] {
  return [
    {
      id: 'performance',
      title: 'Rapport de performance',
      description: 'Vue complète de tes portefeuilles : gains et pertes, répartition et indicateurs clés.',
      icon: TrendingUp,
      color: 'text-accent',
      bgColor: 'bg-accent/10',
      actions: [
        {
          label: 'PDF',
          icon: FileText,
          onClick: () =>
            download('performance-pdf', reportFiles.performancePdf, `rapport_performance_${today()}.pdf`),
        },
        {
          label: 'Excel',
          icon: FileSpreadsheet,
          onClick: () =>
            download('performance-excel', reportFiles.performanceExcel, `rapport_performance_${today()}.xlsx`),
        },
      ],
    },
    {
      id: 'transactions',
      title: 'Historique des transactions',
      description: 'Export complet de toutes tes transactions, pour archivage ou comptabilité.',
      icon: Calendar,
      color: 'text-accent',
      bgColor: 'bg-accent/10',
      actions: [
        {
          label: 'PDF',
          icon: FileText,
          onClick: () =>
            download('transactions-pdf', reportFiles.transactionsPdf, `rapport_transactions_${today()}.pdf`),
        },
        {
          label: 'Excel',
          icon: FileSpreadsheet,
          onClick: () =>
            download('transactions-excel', reportFiles.transactionsExcel, `rapport_transactions_${today()}.xlsx`),
        },
        {
          label: 'CSV',
          icon: Download,
          onClick: () =>
            download('transactions-csv', reportFiles.transactionsCsv, `rapport_transactions_${today()}.csv`),
        },
      ],
    },
  ]
}

export function cryptoTaxCard(download: DownloadReport, [year, setYear]: YearChoice): ReportCard {
  return {
    id: 'tax-crypto',
    title: 'Actifs numériques (2086)',
    description: 'Formulaire 2086 pour déclarer tes plus-values sur crypto-actifs.',
    icon: Bitcoin,
    color: 'text-warning',
    bgColor: 'bg-warning/10',
    yearSelector: true,
    yearValue: year,
    onYearChange: setYear,
    actions: [
      {
        label: 'PDF',
        icon: FileText,
        onClick: () =>
          download('tax-crypto-pdf', () => reportFiles.cryptoTaxPdf(parseInt(year)), `declaration_2086_crypto_${year}.pdf`),
      },
      {
        label: 'Excel',
        icon: FileSpreadsheet,
        onClick: () =>
          download(
            'tax-crypto-excel',
            () => reportFiles.cryptoTaxExcel(parseInt(year)),
            `declaration_2086_crypto_${year}.xlsx`,
          ),
      },
    ],
  }
}

export const STOCKS_TAX_CARD: ReportCard = {
  id: 'tax-stocks',
  title: 'Valeurs mobilières — bientôt disponible',
  description:
    'Plus-values et dividendes sur actions, ETF et obligations (prélèvement forfaitaire unique ou barème progressif). Ces exports ne sont pas encore disponibles.',
  icon: BarChart3,
  color: 'text-accent',
  bgColor: 'bg-accent/10',
  unavailable: true,
  actions: [
    { label: 'PDF', icon: FileText },
    { label: 'Excel', icon: FileSpreadsheet },
  ],
}
