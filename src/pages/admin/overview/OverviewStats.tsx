import { Inbox, Palette, PiggyBank, Wallet } from 'lucide-react'
import { Link } from 'react-router'
import { money } from '../../../lib'

interface Props {
  currency: string
  /** Accepted and not finished. */
  inProgress: number
  /** Waiting for the artist's answer. */
  requests: number
  /** How many commissions still have money owed, and how much in all (in cents). */
  owing: number
  outstanding: number
  earnedThisMonth: number
  earnedTotal: number
}

/** The four numbers at the top of the dashboard. */
export function OverviewStats({
  currency,
  inProgress,
  requests,
  owing,
  outstanding,
  earnedThisMonth,
  earnedTotal,
}: Props) {
  return (
    <div className="stats">
      <Link to="/admin/commissions" className="stat card">
        <div className="stat-label">
          <Palette /> In progress
        </div>
        <div className="stat-value">{inProgress}</div>
        <div className="stat-sub">accepted and not finished</div>
      </Link>
      <Link to="/admin/commissions" className="stat card">
        <div className="stat-label">
          <Inbox /> New requests
        </div>
        <div className="stat-value">{requests}</div>
        <div className="stat-sub">{requests ? 'waiting for your answer' : 'all caught up'}</div>
      </Link>
      <div className="stat card">
        <div className="stat-label">
          <Wallet /> Still owed
        </div>
        <div className="stat-value">{money(outstanding, currency)}</div>
        <div className="stat-sub">
          across {owing} {owing === 1 ? 'commission' : 'commissions'}
        </div>
      </div>
      <div className="stat card">
        <div className="stat-label">
          <PiggyBank /> Earned this month
        </div>
        <div className="stat-value">{money(earnedThisMonth, currency)}</div>
        <div className="stat-sub">{money(earnedTotal, currency)} all time</div>
      </div>
    </div>
  )
}
