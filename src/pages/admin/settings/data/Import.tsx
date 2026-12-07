import { FileSpreadsheet, Upload } from 'lucide-react'
import { useState } from 'react'
import { decode, readCsv } from '../../../../import/csv'
import { showToast } from '../../../../ui/toast'
import { ImportDialog } from './ImportDialog'

const MAX_BYTES = 5 * 1024 * 1024

/** Brings in commissions from a spreadsheet, for artists who kept a list before. */
export function ImportCard() {
  const [table, setTable] = useState<string[][] | null>(null)
  const open = async (file: File | undefined) => {
    if (!file) return

    if (/\.(xlsx?|ods|numbers)$/i.test(file.name)) {
      showToast('Please save the spreadsheet as CSV first, then choose that file.', 'error')
      return
    }

    if (file.size > MAX_BYTES) {
      showToast('That file is too large.', 'error')
      return
    }

    const rows = readCsv(decode(await file.arrayBuffer()))
    if (rows.length < 2) showToast('The file needs a line with headings and at least one line below it.', 'error')
    else setTable(rows)
  }

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <FileSpreadsheet /> Import commissions
        </h3>
      </div>
      <p className="muted small">
        Bring in a list you kept before. In Excel or Google Sheets, save it as CSV with one commission per line and
        headings on top. You see everything before it is saved, and no client is emailed.
      </p>
      <div>
        <label className="btn secondary">
          <Upload />
          Choose a CSV file
          <input
            type="file"
            hidden
            accept=".csv,.tsv,.txt,text/csv"
            onChange={(e) => {
              void open(e.target.files?.[0])
              // So the same file can be chosen again.
              e.target.value = ''
            }}
          />
        </label>
      </div>
      {table && <ImportDialog table={table} onClose={() => setTable(null)} />}
    </div>
  )
}
