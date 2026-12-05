// Turns database rows into the shapes the front end works with.
import type {
  Addon,
  Attachment,
  ChosenAddon,
  Commission,
  CommissionType,
  FinishedFile,
  Payment,
  Review,
  Showcase,
  ShowcaseMedia,
  SiteSettings,
  Update,
  Work,
} from '../shared/types'
import { storedAnswers } from '../shared/types'
import { db } from './db'
import type { Row } from './http'
import { pinsOf } from './pins'
import { getSettings } from './settings'

export const mapType = (r: Row): CommissionType => ({
  id: r.id,
  name: r.name,
  description: r.description,
  price: r.price,
  active: !!r.active,
  sort: r.sort,
  slots: r.slots ?? null,
  shipping: r.shipping ?? null,
  // Filled in where the open commissions are counted (slots.ts).
  slotsLeft: null,
})

export const mapAddon = (r: Row): Addon => ({
  id: r.id,
  name: r.name,
  description: r.description,
  price: r.price,
  percent: r.percent,
  multiple: !!r.multiple,
  active: !!r.active,
  types: JSON.parse(r.types) as number[],
})

function chosenAddons(raw: unknown): ChosenAddon[] {
  try {
    const list: unknown = JSON.parse(String(raw ?? '[]'))
    return Array.isArray(list) ? (list as ChosenAddon[]) : []
  } catch {
    return []
  }
}

/** The deposit due on a commission: its own amount, or the site's standard share of the price. Never more than the price. */
function depositDue(r: Row, settings: SiteSettings): number {
  if (r.price === null) return r.deposit ?? 0
  return Math.min(r.price, r.deposit ?? Math.round((r.price * settings.depositPercent) / 100))
}

export const mapCommission = (r: Row, settings: SiteSettings = getSettings()): Commission => ({
  addons: chosenAddons(r.addons),
  deposit: depositDue(r, settings),
  depositOwn: r.deposit ?? null,
  revisions: r.revisions ?? settings.revisionRounds,
  revisionsOwn: r.revisions ?? null,
  revisionsUsed: r.revisions_used ?? 0,
  termsAcceptedAt: r.terms_accepted_at ?? null,
  answers: storedAnswers(r.answers),
  shippingAddress: r.shipping_address ?? '',
  shippingFee: r.shipping_fee ?? null,
  tracking: r.tracking ?? '',
  shippedAt: r.shipped_at ?? null,
  streamShow: !!r.stream_show,
  id: r.id,
  code: r.code,
  clientName: r.client_name,
  clientContact: r.client_contact,
  typeName: r.type_name,
  title: r.title,
  description: r.description,
  refs: r.refs,
  status: r.status,
  price: r.price,
  paid: r.paid ?? 0,
  dueDate: r.due_date,
  privateNotes: r.private_notes,
  holdFiles: !!r.hold_files,
  clientUnread: r.client_unread ?? 0,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
})

export const mapPayment = (r: Row): Payment => ({
  id: r.id,
  amount: r.amount,
  method: r.method,
  note: r.note,
  paidAt: r.paid_at,
})
/** The conversation on a commission, newest first, with the preview images of each update. */
export function updatesOf(commissionId: number): Update[] {
  const images = db
    .prepare(
      'SELECT ui.id, ui.update_id, ui.width, ui.height FROM update_images ui JOIN updates u ON u.id = ui.update_id WHERE u.commission_id = ? ORDER BY ui.id',
    )
    .all(commissionId) as Row[]
  const media = db
    .prepare(
      'SELECT m.id, m.update_id, m.kind, m.name FROM update_media m JOIN updates u ON u.id = m.update_id WHERE u.commission_id = ? ORDER BY m.id',
    )
    .all(commissionId) as Row[]
  const pins = pinsOf(commissionId)
  return (db.prepare('SELECT * FROM updates WHERE commission_id = ? ORDER BY id DESC').all(commissionId) as Row[]).map(
    (r) => ({
      id: r.id,
      message: r.message,
      createdAt: r.created_at,
      author: r.author === 'client' ? 'client' : 'artist',
      approval: r.approval === 'pending' || r.approval === 'approved' || r.approval === 'changes' ? r.approval : null,
      images: images.filter((i) => i.update_id === r.id).map((i) => ({ id: i.id, width: i.width, height: i.height })),
      media: media
        .filter((m) => m.update_id === r.id)
        .map((m) => ({ id: m.id, kind: m.kind === 'video' ? 'video' : 'audio', name: m.name })),
      pins: pins.get(r.id) ?? [],
    }),
  )
}

export const updateImage = (data: Uint8Array) =>
  new Response(new Uint8Array(data), {
    headers: {
      'Content-Type': 'image/webp',
      'Cache-Control': 'private, max-age=86400',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  })
export const mapFile = (r: Row): FinishedFile => ({ id: r.id, name: r.name, size: r.size, createdAt: r.created_at })
export const filesOf = (commissionId: number) =>
  db
    .prepare('SELECT * FROM deliverables WHERE commission_id = ? ORDER BY id')
    .all(commissionId)
    .map((r) => mapFile(r as Row))
/** Finished files unlock for the client straight away, or once nothing is owed when they are on hold. */
export const filesReleased = (cm: Commission) => !cm.holdFiles || (cm.price !== null && cm.paid >= cm.price)
export const mapAttachment = (r: Row): Attachment => ({
  id: r.id,
  name: r.name,
  mime: r.mime,
  size: r.size,
  createdAt: r.created_at,
})
export const mapWork = (r: Row): Work => ({
  id: r.id,
  title: r.title,
  width: r.width,
  height: r.height,
  createdAt: r.created_at,
})
export const mapReview = (r: Row): Review => ({
  id: r.id,
  author: r.author,
  body: r.body,
  rating: r.rating,
  approved: !!r.approved,
  fromClient: r.commission_id !== null,
  createdAt: r.created_at,
})

export const allWorks = () =>
  db
    .prepare('SELECT * FROM works ORDER BY id DESC')
    .all()
    .map((r) => mapWork(r as Row))
export const allShowcaseMedia = (): ShowcaseMedia[] =>
  (db.prepare('SELECT id, title, kind, created_at FROM showcase_media ORDER BY id DESC').all() as Row[]).map((r) => ({
    id: r.id,
    title: r.title,
    kind: r.kind === 'video' ? 'video' : 'audio',
    createdAt: r.created_at,
  }))
export const showcase = (): Showcase => ({
  works: allWorks(),
  media: allShowcaseMedia(),
  reviews: db
    .prepare('SELECT * FROM reviews ORDER BY approved, id DESC')
    .all()
    .map((r) => mapReview(r as Row)),
})
