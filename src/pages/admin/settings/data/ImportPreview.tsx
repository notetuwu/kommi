import { STATUS_LABEL } from '../../../../../shared/types'
import type { Read } from '../../../../import/columns'
import { formatDate, money } from '../../../../lib'

interface Props {
  reads: (Read & { title: string; known: boolean })[]
  currency: string
}

const SHOWN = 100

/** What will be added, line by line, with anything that could not be read. */
export function ImportPreview({ reads, currency }: Props) {
  const skipped = reads.filter((read) => read.broken || read.known).length
  const unsure = reads.filter((read) => !read.broken && !read.known && read.problems.length > 0).length
  const amount = (value: number | null | undefined) =>
    value === null || value === undefined ? '-' : money(value, currency)

  return (
    <div>
      <p className="row wrap" style={{ marginBottom: 8 }}>
        <strong>{reads.length - skipped} ready to import</strong>
        {unsure > 0 && <span className="chip warn">{unsure} with something unreadable</span>}
        {skipped > 0 && <span className="chip">{skipped} skipped</span>}
      </p>
      <div className="import-preview">
        <table className="income-table">
          <thead>
            <tr>
              <th>Commission</th>
              <th>Status</th>
              <th>Price</th>
              <th>Paid</th>
              <th>Date</th>
              <th>Due</th>
            </tr>
          </thead>
          <tbody>
            {reads.slice(0, SHOWN).map((read, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: lines of a file, which never move
              <tr key={i} className={read.broken || read.known ? 'skipped' : ''}>
                <td>
                  {read.title}
                  <div className="muted">{read.row.clientName}</div>
                  {read.known && <span className="chip">Already here</span>}
                  {!read.known && read.problems.length > 0 && (
                    <span className="chip warn">{read.problems.join(' · ')}</span>
                  )}
                </td>
                <td>{STATUS_LABEL[read.row.status]}</td>
                <td>{amount(read.row.price)}</td>
                <td>{amount(read.row.paid)}</td>
                <td>{read.row.date ? formatDate(read.row.date) : '-'}</td>
                <td>{read.row.dueDate ? formatDate(read.row.dueDate) : '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {reads.length > SHOWN && (
        <p className="muted small">
          The first {SHOWN} of {reads.length} lines are shown.
        </p>
      )}
    </div>
  )
}
