import { ArrowRight, CalendarClock, HandCoins, Inbox, Palette, PiggyBank, Wallet } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { ACTIVE, type AdminOverview } from '../../../shared/types'
import { api } from '../../api'
import { BarList, ChartCard, DataTable, TrendChart } from '../../charts'
import { money, owed } from '../../lib'
import { useSite } from '../../site'
import { DueTag, Loader, StatusBadge, useToast } from '../../ui'
import { GettingStarted } from './GettingStarted'
import { IncomeCard } from './Income'

const MAX_TYPES = 6

/** "2026-11" -> { label: "Nov", name: "November 2026" } */
function monthNames(month: string) {
  const date = new Date(`${month}-01T00:00`)
  return {
    label: date.toLocaleDateString(undefined, { month: 'short' }),
    name: date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }),
  }
}

export default function Overview() {
  const { site } = useSite()
  const { currency } = site.settings
  const toast = useToast()
  const [data, setData] = useState<AdminOverview | null>(null)

  useEffect(() => {
    api
      .overview()
      .then(setData)
      .catch((err: Error) => toast(err.message, 'error'))
  }, [toast])

  if (!data) return <Loader />

  const { commissions } = data
  const requests = commissions.filter((c) => c.status === 'requested')
  const active = commissions.filter((c) => ACTIVE.includes(c.status))
  const billable = commissions.filter((c) => ACTIVE.includes(c.status) || c.status === 'completed')
  const owing = billable.filter((c) => owed(c) > 0).sort((a, b) => owed(b) - owed(a))
  const outstanding = owing.reduce((sum, c) => sum + owed(c), 0)
  const dueSoon = active.filter((c) => c.dueDate).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!))

  const months = data.monthly.map((m) => ({ ...monthNames(m.month), value: m.total }))
  const yearTotal = months.reduce((sum, m) => sum + m.value, 0)

  // Past a handful of types, the smallest fold into "Other" so the list stays readable.
  const types = [...data.byType]
  if (types.length > MAX_TYPES) {
    const tail = types.splice(MAX_TYPES - 1)
    types.push({ name: 'Other', count: tail.reduce((n, t) => n + t.count, 0), earned: tail.reduce((n, t) => n + t.earned, 0) })
  }

  const compact = (value: number) => {
    try {
      return new Intl.NumberFormat(undefined, { style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1 }).format(value / 100)
    } catch {
      return money(value, currency)
    }
  }

  return (
    <>
      <h1 className="admin-title">Dashboard</h1>
      <GettingStarted />

      <div className="stats">
        <Link to="/admin/commissions" className="stat card">
          <div className="stat-label">
            <Palette /> In progress
          </div>
          <div className="stat-value">{active.length}</div>
          <div className="stat-sub">accepted and not finished</div>
        </Link>
        <Link to="/admin/commissions" className="stat card">
          <div className="stat-label">
            <Inbox /> New requests
          </div>
          <div className="stat-value">{requests.length}</div>
          <div className="stat-sub">{requests.length ? 'waiting for your answer' : 'all caught up'}</div>
        </Link>
        <div className="stat card">
          <div className="stat-label">
            <Wallet /> Still owed
          </div>
          <div className="stat-value">{money(outstanding, currency)}</div>
          <div className="stat-sub">
            across {owing.length} {owing.length === 1 ? 'commission' : 'commissions'}
          </div>
        </div>
        <div className="stat card">
          <div className="stat-label">
            <PiggyBank /> Earned this month
          </div>
          <div className="stat-value">{money(data.earnedThisMonth, currency)}</div>
          <div className="stat-sub">{money(data.earnedTotal, currency)} all time</div>
        </div>
      </div>

      <div className="dash-grid">
        <div className="dash-col">
          <ChartCard
            title="Income by month"
            subtitle={`Payments received, last 12 months · ${money(yearTotal, currency)} in total`}
            chart={
              yearTotal > 0 ? (
                <TrendChart data={months} format={(v) => money(v, currency)} formatTick={compact} />
              ) : (
                <p className="muted small chart-empty">No payments recorded in the last 12 months.</p>
              )
            }
            table={<DataTable head={['Month', 'Received']} rows={[...months].reverse().map((m) => [m.name, money(m.value, currency)])} />}
          />

          <ChartCard
            title="Earned by commission type"
            subtitle="Payments received, all time"
            chart={
              types.some((t) => t.earned > 0) ? (
                <BarList
                  data={types.map((t) => ({ name: t.name, value: t.earned, note: `${t.count} ${t.count === 1 ? 'commission' : 'commissions'}` }))}
                  format={(v) => money(v, currency)}
                />
              ) : (
                <p className="muted small chart-empty">Nothing earned yet.</p>
              )
            }
            table={<DataTable head={['Type', 'Commissions', 'Received']} rows={types.map((t) => [t.name, t.count, money(t.earned, currency)])} />}
          />

          <IncomeCard currency={currency} />
        </div>

        <div className="dash-col">
          <div className="card pad">
            <div className="card-head">
              <h3>
                <CalendarClock /> Due next
              </h3>
            </div>
            {dueSoon.length === 0 ? (
              <p className="muted small">No active commission has a due date.</p>
            ) : (
              dueSoon.slice(0, 5).map((c) => (
                <Link key={c.id} to={`/admin/c/${c.id}`} className="line-item dash-row">
                  <span className="grow">
                    <strong className="clamp1">{c.title}</strong>
                    <span className="muted small clamp1">{c.clientName}</span>
                  </span>
                  <DueTag date={c.dueDate} />
                </Link>
              ))
            )}
          </div>

          <div className="card pad">
            <div className="card-head">
              <h3>
                <HandCoins /> Waiting on payment
              </h3>
              {owing.length > 5 && (
                <Link to="/admin/commissions" className="btn ghost sm">
                  All <ArrowRight />
                </Link>
              )}
            </div>
            {owing.length === 0 ? (
              <p className="muted small">Nobody owes anything right now.</p>
            ) : (
              owing.slice(0, 5).map((c) => (
                <Link key={c.id} to={`/admin/c/${c.id}`} className="line-item dash-row">
                  <span className="grow">
                    <strong className="clamp1">{c.title}</strong>
                    <span className="muted small clamp1">{c.clientName}</span>
                  </span>
                  <StatusBadge status={c.status} />
                  <strong className="tnum" style={{ minWidth: 64, textAlign: 'right' }}>
                    {money(owed(c), currency)}
                  </strong>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    </>
  )
}
