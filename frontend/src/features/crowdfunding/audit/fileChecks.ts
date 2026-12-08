import type { FileRejection } from 'react-dropzone'

const MAX_FILES = 5
const MAX_SIZE = 10 * 1024 * 1024

const isPdf = (file: File) => file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')

export function sortFiles(current: File[], accepted: File[], rejections: FileRejection[]) {
  const kept = [...current]
  const refused: string[] = []
  for (const file of [...accepted, ...rejections.map((r) => r.file)]) {
    if (!isPdf(file)) refused.push(`${file.name} : ce n’est pas un PDF.`)
    else if (file.size > MAX_SIZE) refused.push(`${file.name} : plus de 10 Mo.`)
    else if (kept.some((k) => k.name === file.name)) refused.push(`${file.name} : déjà ajouté.`)
    else if (kept.length >= MAX_FILES) refused.push(`${file.name} : ${MAX_FILES} fichiers maximum.`)
    else kept.push(file)
  }
  return { kept, refused }
}

type FailedRequest = { code?: string; response?: { status?: number; data?: { detail?: unknown } } }

export function analyzeErrorMessage(error: unknown): string {
  const { code, response } = (error ?? {}) as FailedRequest
  const status = response?.status
  const detail = response?.data?.detail
  if (code === 'ECONNABORTED') return 'L’analyse a pris trop de temps. Réessaie dans un instant.'
  if (status === 503) return 'Le service d’analyse est indisponible. Réessaie dans quelques minutes.'
  if (status !== undefined && status < 500) {
    if (typeof detail === 'string') return detail
    const first = Array.isArray(detail) ? (detail[0] as { msg?: unknown } | undefined) : undefined
    if (typeof first?.msg === 'string') return first.msg
  }
  return 'L’analyse a échoué. Réessaie dans un instant.'
}
