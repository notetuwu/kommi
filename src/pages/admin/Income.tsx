import { Download, ReceiptText } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Income } from '../../../shared/types'
import { api, incomeExportUrl } from '../../api'
import { money } from '../../lib'
import { useToast } from '../../ui'

/** Payments received in one calendar year: the total, who paid, and the whole list as a spreadsheet. */
export function IncomeCard({ currency }: { currency: string }) {
  const toast = useToast()
  const [year, setYear] = useState<number | undefined>()
  const [data, setData] = useState<Income | null>(null)

  useEffect(() => {
    let cancelled = false
    api
      .income(year)
      .then((income) => !cancelled && setData(income))
      .catch((err: Error) => toast(err.message, 'error'))
    return () => {
      cancelled = true
    }
  }, [year, toast])

  if (!data) return null
  const monthName = (month: string) => new Date(`${month}-01T00:00`).toLocaleDateString('en', { month: 'long' })

  return (
    <div className="card pad">
      <div className="card-head">
        <h3>
          <ReceiptText /> Income records
        </h3>
        <div className="row">
          <select className="input" style={{ minHeight: 34, width: 'auto', paddingTop: 4, paddingBottom: 4 }} value={data.year} onChange={(e) => setYear(Number(e.target.value))} aria-label="Year">
            {data.years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <a className="btn secondary sm" href={incomeExportUrl(data.year)} download>
            <Download />
            Spreadsheet
          </a>
        </div>
      </div>
      <div className="pay-summary" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <div>
          <small>Received in {data.year}</small>
          <strong>{money(data.total, currency)}</strong>
        </div>
        <div>
          <small>Payments</small>
          <strong>{data.count}</strong>
        </div>
      </div>
      {data.count === 0 ? (
        <p className="muted small">No payments were recorded in {data.year}.</p>
      ) : (
        <div className="income-tables">
          <table className="income-table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Payments</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {data.months
                .filter((m) => m.count > 0)
                .map((m) => (
                  <tr key={m.month}>
                    <td>{monthName(m.month)}</td>
                    <td>{m.count}</td>
                    <td>{money(m.total, currency)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <table className="income-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Payments</th>
                <th>Received</th>
              </tr>
            </thead>
            <tbody>
              {data.clients.slice(0, 8).map((client, i) => (
                <tr key={i}>
                  <td>{client.name}</td>
                  <td>{client.count}</td>
                  <td>{money(client.total, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted small" style={{ marginTop: 12 }}>
        The spreadsheet lists every payment of the year with its date, client, commission and method, ready for your own bookkeeping or tax return. It counts
        money when it arrived, not when the commission was finished.
      </p>
    </div>
  )
}
