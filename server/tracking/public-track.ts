// What a client's tracking page is sent: everything about their commission that is theirs to see.
import type { Commission, PublicTrack } from '../../shared/types'
import { filesOf, filesReleased, updatesOf } from '../commissions/model'
import { db } from '../core/db'
import type { Row } from '../core/http'
import { loyaltyOnTrack } from '../loyalty/loyalty'
import { receiptNote } from '../payments/income.routes'
import { extraRequests, offeredExtras } from './extras'
import { licenceOn, rightsGranted } from './licences'

/** What the client may see of their commission. */
export function publicTrack(cm: Commission): PublicTrack {
  const track: PublicTrack = {
    code: cm.code,
    clientName: cm.clientName.split(/\s+/)[0] ?? '',
    typeName: cm.typeName,
    process: cm.process,
    title: cm.title,
    status: cm.status,
    // The starting price is only an estimate until the request has been accepted.
    price: cm.status === 'requested' ? null : cm.price,
    paid: cm.paid,
    dueDate: cm.dueDate,
    createdAt: cm.createdAt,
    updates: updatesOf(cm.id),
    canReview: cm.status === 'completed' && !db.prepare('SELECT 1 FROM reviews WHERE commission_id = ?').get(cm.id),
    files: filesOf(cm.id),
    filesLocked: false,
    addons: cm.addons,
    extrasOffered: offeredExtras(cm),
    extraRequests: extraRequests(cm.id),
    // Like the price, the deposit only counts once the request has been accepted.
    deposit: cm.status === 'requested' ? 0 : cm.deposit,
    revisions: cm.revisions,
    revisionsUsed: cm.revisionsUsed,
    payments: (
      db
        .prepare('SELECT id, amount, method, paid_at FROM payments WHERE commission_id = ? ORDER BY paid_at, id')
        .all(cm.id) as Row[]
    ).map((r) => ({
      id: r.id,
      amount: r.amount,
      method: r.method,
      paidAt: r.paid_at,
    })),
    termsAcceptedAt: cm.termsAcceptedAt,
    termsText:
      (db.prepare('SELECT terms_text FROM commissions WHERE id = ?').get(cm.id) as Row | undefined)?.terms_text ?? null,
    rights: rightsGranted(cm) ? licenceOn(cm.id) : null,
    receiptNote: receiptNote(),
    // Never the address: only the artist sees that.
    shipping:
      cm.shippingFee !== null || cm.shippedAt
        ? { fee: cm.shippingFee, shippedAt: cm.shippedAt, tracking: cm.tracking }
        : null,
    loyalty: loyaltyOnTrack(cm),
  }

  track.filesLocked = track.files.length > 0 && !filesReleased(cm)

  return track
}
