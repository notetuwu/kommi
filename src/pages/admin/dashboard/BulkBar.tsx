import { Ban, Trash2 } from 'lucide-react'
import { Button } from '../../../ui'

interface Props {
  count: number
  deleting: boolean
  onClear: () => void
  onDelete: (block: boolean) => void
}

/** Acts on the ticked commissions: clearing up after a wave of spam. */
export function BulkBar({ count, deleting, onClear, onDelete }: Props) {
  return (
    <section className="card bulk-bar" aria-label="Selected commissions">
      <strong className="grow">{count} selected</strong>
      <Button variant="ghost" size="sm" onClick={onClear} disabled={deleting}>
        Clear
      </Button>
      <Button variant="danger" size="sm" onClick={() => onDelete(false)} loading={deleting}>
        {!deleting && <Trash2 />}
        Delete
      </Button>
      <Button variant="danger" size="sm" onClick={() => onDelete(true)} disabled={deleting}>
        <Ban />
        Delete and block senders
      </Button>
    </section>
  )
}
