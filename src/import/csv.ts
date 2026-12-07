/** Reads a spreadsheet saved as text (CSV). The sign between columns is worked out from the first line. */
export function readCsv(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '')
  const first = clean.split(/\r?\n/, 1)[0]
  const signs = [',', ';', '\t']
  const sign = signs.reduce((best, one) => (first.split(one).length > first.split(best).length ? one : best))
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const endRow = () => {
    row.push(cell)
    if (row.some((value) => value.trim())) rows.push(row.map((value) => value.trim()))
    row = []
    cell = ''
  }

  for (let i = 0; i < clean.length; i++) {
    const char = clean[i]
    if (quoted) {
      if (char !== '"') cell += char
      else if (clean[i + 1] === '"') {
        cell += '"'
        i++
      } else quoted = false
    } else if (char === '"' && cell.trim() === '') {
      cell = ''
      quoted = true
    } else if (char === sign) {
      row.push(cell)
      cell = ''
    } else if (char === '\n') endRow()
    else if (char !== '\r') cell += char
  }

  endRow()

  return rows
}

/** The text of a file. Older Excel files are not UTF-8. */
export function decode(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}
