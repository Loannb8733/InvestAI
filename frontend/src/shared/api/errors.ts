export function serverMessage(error: unknown): string | undefined {
  const detail = (error as { response?: { data?: { detail?: unknown } } } | undefined)?.response?.data?.detail
  return typeof detail === 'string' ? detail : undefined
}

export function clientErrorMessage(error: unknown): string | undefined {
  const status = (error as { response?: { status?: number } } | undefined)?.response?.status
  return status !== undefined && status < 500 ? serverMessage(error) : undefined
}
