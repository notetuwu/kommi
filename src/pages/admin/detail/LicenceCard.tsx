import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, ExternalLink } from 'lucide-react'
import { Link } from 'react-router'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { queries } from '../../../api/queries'
import { useSaveCommission } from '../../../api/save'
import { owed } from '../../../lib'
import { Dropdown } from '../../../ui'

/** Which usage rights the client gets with the finished piece. */
export function LicenceCard({ data }: { data: CommissionDetail }) {
  const { data: licences } = useQuery(queries.licences())
  const pick = useSaveCommission(data.id, {
    save: (licenceId: number | null) => api.pickLicence(data.id, licenceId),
    done: (next) => (next.licence ? `Usage rights: ${next.licence.name}` : 'No usage rights page'),
  })
  if (!licences) return null
  const { licence } = data
  const current = licences.find((one) => one.name === licence?.name && one.body === licence?.body)
  const granted = data.status === 'completed' && owed(data) === 0
  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <BadgeCheck /> Usage rights
        </h3>
        {licence && granted && (
          <a className="btn ghost sm" href={`/rights/${licence.code}`} target="_blank" rel="noreferrer">
            <ExternalLink />
            Open page
          </a>
        )}
      </div>
      {licences.length === 0 && !licence ? (
        <p className="muted small">
          Give clients a page that says what they may do with the piece. Write your licences first, in{' '}
          <Link to="/admin/settings#page">Settings</Link>.
        </p>
      ) : (
        <>
          <Dropdown
            variant="field"
            label="Usage rights"
            value={licence ? (current?.id ?? -1) : 0}
            options={[
              { value: 0, name: 'None' },
              // Granted earlier, and changed or deleted in Settings since.
              ...(licence && !current ? [{ value: -1, name: `${licence.name} (as granted)` }] : []),
              ...licences.map((one) => ({ value: one.id, name: one.name })),
            ]}
            onPick={(value) => {
              if (value >= 0 && value !== (licence ? current?.id : 0)) pick.mutate(value || null)
            }}
          />
          {licence && (
            <p className="muted small">
              {granted
                ? 'The client can now open and share the page.'
                : 'The client gets the page once the commission is completed and paid in full.'}
            </p>
          )}
        </>
      )}
    </div>
  )
}
