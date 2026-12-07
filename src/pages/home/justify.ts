/**
 * Justified rows: pieces go into rows that are each filled edge to edge, all pieces in a row as tall as each
 * other, each as wide as its shape asks. A row is closed once it would come out no taller than `target`.
 * The last row is stretched too, unless that would make it much taller than the others; then it keeps the
 * target height and leaves room at its end.
 */
export function justifyRows(
  aspects: number[],
  width: number,
  target: number,
  gap: number,
): { rows: number[][]; lastStretched: boolean } {
  const rows: number[][] = []
  let row: number[] = []
  let sum = 0
  const heightOf = (count: number, total: number) => (width - gap * (count - 1)) / total
  aspects.forEach((aspect, i) => {
    row.push(i)
    sum += aspect

    if (heightOf(row.length, sum) <= target) {
      rows.push(row)
      row = []
      sum = 0
    }
  })

  if (!row.length) return { rows, lastStretched: true }
  rows.push(row)

  return { rows, lastStretched: heightOf(row.length, sum) <= target * 1.6 }
}
