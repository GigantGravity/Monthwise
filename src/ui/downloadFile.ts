/** Startet im Browser den Download einer Textdatei */
export function downloadTextFile(fileName: string, content: string, mimeType: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type: `${mimeType};charset=utf-8` }))
  link.download = fileName
  link.click()
  URL.revokeObjectURL(link.href)
}
