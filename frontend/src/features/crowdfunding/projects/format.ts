export function decodedName(name: string) {
  try {
    return decodeURIComponent(name)
  } catch {
    return name
  }
}

export function localToday() {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}
