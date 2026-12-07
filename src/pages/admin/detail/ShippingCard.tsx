import { Package, Truck, Undo2 } from 'lucide-react'
import { useState } from 'react'
import type { CommissionDetail } from '../../../../shared/types'
import { api } from '../../../api'
import { useSaveCommission } from '../../../api/save'
import { formatDate, money } from '../../../lib'
import { Button, CopyButton } from '../../../ui'

/** For a commission that ships a physical item: where it goes, and marking it as sent. */
export function ShippingCard({ data, currency }: { data: CommissionDetail; currency: string }) {
  const [tracking, setTracking] = useState(data.tracking)
  const send = useSaveCommission(data.id, {
    save: (value: string) => api.markShipped(data.id, value),
    done: data.shippedAt ? 'Tracking saved' : 'Marked as sent',
  })

  const undo = useSaveCommission(data.id, { save: () => api.unmarkShipped(data.id), done: 'No longer marked as sent' })
  if (data.shippingFee === null && !data.shippedAt) return null

  return (
    <div className="card pad stack">
      <div className="card-head" style={{ marginBottom: 0 }}>
        <h3>
          <Package /> Shipping
        </h3>
        {data.shippingFee !== null && (
          <span className="muted small">{money(data.shippingFee, currency)} in the price</span>
        )}
      </div>
      {data.shippingAddress && (
        <div className="shipping-address">
          <span className="prewrap">{data.shippingAddress}</span>
          <CopyButton text={data.shippingAddress} label="Copy" />
        </div>
      )}
      <label className="field">
        <span className="label">Tracking number or link</span>
        <input
          className="input"
          value={tracking}
          onChange={(e) => setTracking(e.target.value)}
          maxLength={300}
          placeholder="Optional"
        />
      </label>
      <div className="row wrap">
        <Button size="sm" loading={send.isPending} onClick={() => send.mutate(tracking)}>
          {!send.isPending && <Truck />}
          {data.shippedAt ? 'Save tracking' : 'Mark as sent'}
        </Button>
        {data.shippedAt && (
          <>
            <span className="muted small">Sent {formatDate(data.shippedAt)}</span>
            <Button variant="ghost" size="sm" onClick={() => undo.mutate()}>
              <Undo2 /> Not sent yet
            </Button>
          </>
        )}
      </div>
      {!data.shippedAt && (
        <p className="muted small">
          The client sees it is on its way, with the tracking, and gets an email if those are on.
        </p>
      )}
    </div>
  )
}
