import { Palette } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { ACTIVE, type Commission } from '../../../../shared/types'
import { formatShortDate, money } from '../../../lib'
import { DueTag, Empty, PayBadge, StatusBadge } from '../../../ui'
import type { Select } from './filters'

interface Props {
  listed: Commission[]
  /** The search text, to explain an empty list. */
  needle: string
  selected: Set<number>
  select: Select
  currency: string
}

/** Every commission that matches the filter, as a table. */
export function ListTable({ listed, needle, selected, select, currency }: Props) {
  const navigate = useNavigate()
  return (
    <div className="card">
      {listed.length === 0 ? (
        <Empty icon={Palette} title={needle ? 'No matches' : 'Nothing here yet'}>
          {needle ? 'Try a different search.' : 'Commissions will show up here.'}
        </Empty>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th style={{ width: 1, paddingRight: 0 }}>
                  <input
                    type="checkbox"
                    className="check"
                    checked={listed.every((c) => selected.has(c.id))}
                    onChange={(e) =>
                      select(
                        listed.map((c) => c.id),
                        e.target.checked,
                      )
                    }
                    aria-label="Select all in this list"
                  />
                </th>
                <th>Commission</th>
                <th>Status</th>
                <th>Payment</th>
                <th className="num">Paid</th>
                <th>Due</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {listed.map((c) => (
                <tr key={c.id} onClick={() => navigate(`/admin/c/${c.id}`)}>
                  <td style={{ paddingRight: 0, cursor: 'default' }} onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      className="check"
                      checked={selected.has(c.id)}
                      onChange={(e) => select([c.id], e.target.checked)}
                      aria-label={`Select ${c.title}`}
                    />
                  </td>
                  <td>
                    <Link to={`/admin/c/${c.id}`} onClick={(e) => e.stopPropagation()}>
                      {c.title}
                    </Link>
                    {c.clientUnread > 0 && (
                      <span className="badge p-partial" style={{ marginLeft: 8 }}>
                        New message
                      </span>
                    )}
                    <div className="muted small">
                      {c.clientName}
                      {c.typeName && ` · ${c.typeName}`}
                    </div>
                  </td>
                  <td>
                    <StatusBadge status={c.status} />
                  </td>
                  <td>
                    <PayBadge commission={c} />
                  </td>
                  <td className="num">
                    {c.price === null ? (
                      <span className="muted">-</span>
                    ) : (
                      <>
                        {money(c.paid, currency)} <span className="muted">/ {money(c.price, currency)}</span>
                      </>
                    )}
                  </td>
                  <td>
                    {c.dueDate ? (
                      <DueTag date={c.dueDate} done={!ACTIVE.includes(c.status)} />
                    ) : (
                      <span className="muted">-</span>
                    )}
                  </td>
                  <td className="muted small" style={{ whiteSpace: 'nowrap' }}>
                    {formatShortDate(c.updatedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
