const CANDIDATE_DELIMITERS = [';', ',', '\t'] as const

/** Erkennt das Trennzeichen an der Zeile, in der es am häufigsten vorkommt (Vorspann-Zeilen haben oft weniger Spalten) */
export function detectDelimiter(text: string): string {
  const sampleLines = text.split(/\r?\n/).slice(0, 30)
  const countMax = (delimiter: string) => Math.max(0, ...sampleLines.map((line) => line.split(delimiter).length - 1))
  return [...CANDIDATE_DELIMITERS].sort((a, b) => countMax(b) - countMax(a))[0]
}

/** Zerlegt CSV-Text in Zeilen und Zellen (RFC 4180: Anführungszeichen, "" als Escape, Zeilenumbrüche in Zellen) */
export function parseCsv(text: string, delimiter = detectDelimiter(text)): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let isQuoted = false

  for (let index = 0; index < text.length; index++) {
    const char = text[index]
    if (isQuoted) {
      if (char === '"' && text[index + 1] === '"') {
        cell += '"'
        index++
      } else if (char === '"') {
        isQuoted = false
      } else {
        cell += char
      }
    } else if (char === '"') {
      isQuoted = true
    } else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }
  return rows.map((cells) => cells.map((value) => value.trim())).filter((cells) => cells.some((value) => value !== ''))
}

/** Banken exportieren teils UTF-8, teils Windows-1252 (z. B. Sparkasse): Umlaute korrekt lesen */
export function decodeCsvBytes(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^\uFEFF/, '')
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}
