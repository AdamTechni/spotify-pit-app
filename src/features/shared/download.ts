export function downloadPdf(bytes: Uint8Array, filename: string) {
  const normalized = new Uint8Array(bytes)
  const blob = new Blob([normalized], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
