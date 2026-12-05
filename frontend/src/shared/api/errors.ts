export function serverMessage(error: unknown): string | undefined {
  const detail = (error as { response?: { data?: { detail?: unknown } } } | undefined)?.response?.data?.detail
  return typeof detail === 'string' ? detail : undefined
}

const status = (error: unknown) => (error as { response?: { status?: number } } | undefined)?.response?.status

export function clientErrorMessage(error: unknown): string | undefined {
  const code = status(error)
  return code !== undefined && code < 500 ? serverMessage(error) : undefined
}

export function validationMessage(error: unknown): string | undefined {
  const code = status(error)
  if (code === undefined || code >= 500) return undefined
  const detail = (error as { response?: { data?: { detail?: unknown } } }).response?.data?.detail
  const first = Array.isArray(detail) ? (detail[0] as { msg?: unknown } | undefined) : undefined
  return typeof first?.msg === 'string' ? first.msg.replace(/^Value error, /, '') : serverMessage(error)
}
