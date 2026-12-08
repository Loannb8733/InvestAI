import { BarChart3, Bitcoin, Calendar, Download, FileSpreadsheet, FileText, TrendingUp } from 'lucide-react'
import { reportFiles, today } from './mutations'
import type { ReportCard } from './types'

export type DownloadReport = (reportType: string, downloadFn: () => Promise<Blob>, filename: string) => void

type YearChoice = [string, (year: string) => void]

export function exportCards(download: DownloadReport): ReportCard[] {
  return [
    {
      id: 'performance',
      title: 'Rapport de Performance',
      description: 'Vue complète de vos portefeuilles avec gains/pertes, allocation et métriques clés.',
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
      title: 'Historique des Transactions',
      description: 'Export complet de toutes vos transactions pour archivage ou comptabilité.',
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
          onClick: () => download('transactions-excel', reportFiles.transactionsExcel, `transactions_${today()}.xlsx`),
        },
        {
          label: 'CSV',
          icon: Download,
          onClick: () => download('transactions-csv', reportFiles.transactionsCsv, `transactions_${today()}.csv`),
        },
      ],
    },
  ]
}

export function cryptoTaxCard(download: DownloadReport, [year, setYear]: YearChoice): ReportCard {
  return {
    id: 'tax-crypto',
    title: 'Actifs Numériques (2086)',
    description: 'Formulaire 2086 pour déclarer vos plus-values sur actifs numériques. Régime fiscal spécifique crypto.',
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

export function stocksTaxCard(download: DownloadReport, [year, setYear]: YearChoice): ReportCard {
  return {
    id: 'tax-stocks',
    title: 'Valeurs Mobilières (Flat Tax) — Bientôt disponible',
    description:
      'Plus-values sur actions, ETF et obligations (PFU 30 % ou barème progressif). Fonctionnalité en cours de développement — les exports ne sont pas encore actifs.',
    icon: BarChart3,
    color: 'text-accent',
    bgColor: 'bg-accent/10',
    yearSelector: true,
    yearValue: year,
    onYearChange: setYear,
    actions: [
      {
        label: 'PDF',
        icon: FileText,
        onClick: () =>
          download(
            'tax-stocks-pdf',
            () => reportFiles.stocksTaxPdf(parseInt(year)),
            `declaration_valeurs_mobilieres_${year}.pdf`,
          ),
      },
      {
        label: 'Excel',
        icon: FileSpreadsheet,
        onClick: () =>
          download(
            'tax-stocks-excel',
            () => reportFiles.stocksTaxExcel(parseInt(year)),
            `declaration_valeurs_mobilieres_${year}.xlsx`,
          ),
      },
    ],
  }
}
