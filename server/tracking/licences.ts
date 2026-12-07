// Usage rights: what a client may do with a finished piece, and the public page that says so.
import type { Commission, Licence, LicenceOnCommission, RightsPage } from '../../shared/types'
import { db } from '../core/db'
import type { Row } from '../core/http'
import { newTrackingCode } from '../core/security'
import { firstName, getSettings } from '../site/settings'

export const allLicences = (): Licence[] =>
  (db.prepare('SELECT * FROM licences ORDER BY sort, id').all() as Row[]).map((r) => ({
    id: r.id,
    name: r.name,
    body: r.body,
    price: r.price,
    percent: r.percent,
    offered: !!r.offered,
  }))

export function licenceOn(commissionId: number): LicenceOnCommission | null {
  const row = db
    .prepare('SELECT licence_name, licence_body, licence_code, licence_names FROM commissions WHERE id = ?')
    .get(commissionId) as Row | undefined
  if (!row?.licence_code) return null

  return { name: row.licence_name, body: row.licence_body, code: row.licence_code, showNames: !!row.licence_names }
}

/** Rights are granted once the piece is finished and nothing is owed. */
export const rightsGranted = (cm: Pick<Commission, 'status' | 'price' | 'paid'>) =>
  cm.status === 'completed' && (cm.price === null || cm.paid >= cm.price)

/** Gives a commission a licence, or takes it away. A change keeps the address of the page. */
export function setLicence(commissionId: number, licence: Pick<Licence, 'name' | 'body'> | null) {
  db.prepare(
    'UPDATE commissions SET licence_name = ?, licence_body = ?, licence_code = ?, licence_names = ? WHERE id = ?',
  ).run(
    licence?.name ?? null,
    licence?.body ?? null,
    licence ? (licenceOn(commissionId)?.code ?? newTrackingCode()) : null,
    licence && licenceOn(commissionId)?.showNames ? 1 : 0,
    commissionId,
  )
}

/** What anyone with the address may see. The title often has the client's name in it, so both are shown or neither. */
export function rightsPage(cm: Commission): RightsPage | null {
  const licence = licenceOn(cm.id)
  if (!licence || !rightsGranted(cm)) return null

  return {
    artist: getSettings().artistName,
    name: licence.name,
    body: licence.body,
    typeName: cm.typeName,
    date: cm.createdAt,
    title: licence.showNames ? cm.title : null,
    clientName: licence.showNames ? firstName(cm.clientName) : null,
  }
}
