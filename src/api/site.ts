import type { EmailOverrides, EmailText } from '../../shared/emails'
import type { AwayInput } from '../../shared/schemas/away'
import type { TestEmailInput } from '../../shared/schemas/emails'
import type { LicenceInput } from '../../shared/schemas/licences'
import type { AddonInput, TypeInput } from '../../shared/schemas/settings'
import type { NewReviewInput } from '../../shared/schemas/showcase'
import type { StreamLayoutInput } from '../../shared/schemas/stream'
import type { Mode, SiteSettings, StreamQueue, Theme } from '../../shared/types'
import { client, send } from './client'

const { admin } = client
const id = (value: number) => ({ id: String(value) })

/** What the artist sets up: settings, types, extras, the gallery, reviews, email texts and the look. */
export const siteApi = {
  saveSettings: (settings: SiteSettings) => send(admin.settings.$put({ json: settings })),
  applyWorkKind: ({ kind, mode }: { kind: string; mode: 'replace' | 'add' }) =>
    send(admin['work-kind'].$post({ json: { kind, mode } })),
  uploadBackground: (image: File, mode: Mode) =>
    send(admin.background.$post({ query: { mode }, form: { images: [image] } })),
  removeBackground: (mode: Mode) => send(admin.background.$delete({ query: { mode } })),
  uploadQuestionImage: (image: File) => send(admin['question-image'].$post({ form: { images: [image] } })),
  uploadLinkIcon: (image: File) => send(admin['link-icon'].$post({ form: { images: [image] } })),
  uploadIcon: (image: File) => send(admin.icon.$post({ form: { images: [image] } })),
  removeIcon: () => send(admin.icon.$delete()),
  uploadFont: (font: File) => send(admin.fonts.$post({ form: { images: [font] } })),
  removeFont: (key: string) => send(admin.fonts[':key'].$delete({ param: { key } })),
  languages: () => send(admin.languages.$get()),
  saveLanguage: ({ code, name, texts }: { code: string; name: string; texts: unknown }) =>
    send(admin.languages[':code'].$put({ param: { code }, json: { name, texts } })),
  removeLanguage: (code: string) => send(admin.languages[':code'].$delete({ param: { code } })),
  emoteSets: () => send(admin.emotes.$get()),
  connectEmotes: (link: string) => send(admin.emotes.$post({ json: { link } })),
  setEmoteSeason: ({ setId, from, to }: { setId: string; from: string; to: string }) =>
    send(admin.emotes[':id'].$patch({ param: { id: setId }, json: { from, to } })),
  removeEmotes: (setId: string) => send(admin.emotes[':id'].$delete({ param: { id: setId } })),
  themes: () => send(admin.themes.$get()),
  saveThemes: (themes: Theme[]) => send(admin.themes.$put({ json: { themes } })),

  startAway: (input: AwayInput) => send(admin.away.$post({ json: input })),
  endAway: () => send(admin.away.$delete()),
  streamAdmin: () => send(admin.stream.$get()),
  createStream: (input: StreamLayoutInput) => send(admin.stream.$post({ json: input })),
  saveStream: (layoutId: number, input: StreamLayoutInput) =>
    send(admin.stream[':id'].$put({ param: id(layoutId), json: input })),
  deleteStream: (layoutId: number) => send(admin.stream[':id'].$delete({ param: id(layoutId) })),
  renewStream: (layoutId: number) => send(admin.stream[':id'].renew.$post({ param: id(layoutId) })),
  setStreamCurrent: (commissionId: number | null) => send(admin['stream-current'].$put({ json: { commissionId } })),
  setStreamQueue: (queue: StreamQueue) => send(admin['stream-queue'].$put({ json: queue })),
  uploadStreamImage: (image: File) => send(admin['stream-images'].$post({ form: { images: [image] } })),

  licences: () => send(admin.licences.$get()),
  createLicence: (input: LicenceInput) => send(admin.licences.$post({ json: input })),
  updateLicence: (licenceId: number, input: LicenceInput) =>
    send(admin.licences[':id'].$patch({ param: id(licenceId), json: input })),
  orderLicences: (order: number[]) => send(admin.licences.order.$put({ json: { order } })),
  deleteLicence: (licenceId: number) => send(admin.licences[':id'].$delete({ param: id(licenceId) })),

  changelog: () => send(admin.changelog.$get()),
  calendar: () => send(admin.calendar.$get()),
  renewCalendar: () => send(admin.calendar.$post()),
  stopCalendar: () => send(admin.calendar.$delete()),

  types: () => send(admin.types.$get()),
  createType: (input: TypeInput) => send(admin.types.$post({ json: input })),
  updateType: (typeId: number, input: TypeInput) => send(admin.types[':id'].$patch({ param: id(typeId), json: input })),
  deleteType: (typeId: number) => send(admin.types[':id'].$delete({ param: id(typeId) })),

  addons: () => send(admin.addons.$get()),
  createAddon: (input: AddonInput) => send(admin.addons.$post({ json: input })),
  updateAddon: (addonId: number, input: AddonInput) =>
    send(admin.addons[':id'].$patch({ param: id(addonId), json: input })),
  deleteAddon: (addonId: number) => send(admin.addons[':id'].$delete({ param: id(addonId) })),

  waitlist: () => send(admin.waitlist.$get()),
  removeFromWaitlist: (entryId: number) => send(admin.waitlist[':id'].$delete({ param: id(entryId) })),
  notifyWaitlist: () => send(admin.waitlist.notify.$post()),
  passWaitlistTurn: (entryId: number) => send(admin.waitlist[':id'].pass.$post({ param: id(entryId) })),

  showcase: () => send(admin.showcase.$get()),
  reorderShowcase: (order: string[]) => send(admin.showcase.order.$put({ json: { order } })),
  movePiece: (move: { key: string; target: string; after: boolean }) => send(admin.showcase.move.$put({ json: move })),
  featurePiece: ({ key, featured }: { key: string; featured: boolean }) =>
    send(admin.showcase.featured.$put({ json: { key, featured } })),
  updateShowcaseMedia: (mediaId: number, title: string) =>
    send(admin['showcase-media'][':id'].$patch({ param: id(mediaId), json: { title } })),
  deleteShowcaseMedia: (mediaId: number) => send(admin['showcase-media'][':id'].$delete({ param: id(mediaId) })),
  /** Pictures for the portfolio; with `tab`, into that tab of the gallery. */
  addWorks: (images: File[], tab: number | null = null) =>
    send(admin.works.$post({ form: { images, tab: tab === null ? '' : String(tab) } })),
  addGalleryTab: (name: string) => send(admin['gallery-tabs'].$post({ json: { name } })),
  renameGalleryTab: (tabId: number, name: string) =>
    send(admin['gallery-tabs'][':id'].$patch({ param: id(tabId), json: { name } })),
  deleteGalleryTab: ({ tabId, pieces }: { tabId: number; pieces: boolean }) =>
    send(admin['gallery-tabs'][':id'].$delete({ param: id(tabId), query: pieces ? { pieces: 'delete' } : {} })),
  orderGalleryTabs: (order: number[]) => send(admin['gallery-tabs'].order.$put({ json: { order } })),
  setPieceTab: ({ key, tab }: { key: string; tab: number | null }) =>
    send(admin.showcase.tab.$put({ json: { key, tab } })),
  addExamples: (typeId: number, images: File[]) =>
    send(admin.works.$post({ form: { images, exampleOf: String(typeId) } })),
  updateWork: (workId: number, title: string) =>
    send(admin.works[':id'].$patch({ param: id(workId), json: { title } })),
  deleteWork: (workId: number) => send(admin.works[':id'].$delete({ param: id(workId) })),
  addReview: (input: NewReviewInput) => send(admin.reviews.$post({ json: input })),
  approveReview: (reviewId: number, approved: boolean) =>
    send(admin.reviews[':id'].$patch({ param: id(reviewId), json: { approved } })),
  deleteReview: (reviewId: number) => send(admin.reviews[':id'].$delete({ param: id(reviewId) })),

  uploadEmailImage: (image: File) => send(admin['email-images'].$post({ form: { images: [image] } })),
  emails: () => send(admin.emails.$get()),
  saveEmails: (emails: EmailOverrides) => send(admin.emails.$put({ json: emails as Record<string, EmailText> })),
  testEmail: (input: TestEmailInput) => send(admin.emails.test.$post({ json: input })),
}

/** How many pictures the server takes in one upload. */
const AT_A_TIME = 8

/** Adds any number of pictures to the portfolio, a few at a time, and answers with the portfolio after the last. */
export async function addWorksInBatches(images: File[], tab: number | null) {
  let showcase = await siteApi.addWorks(images.slice(0, AT_A_TIME), tab)

  for (let from = AT_A_TIME; from < images.length; from += AT_A_TIME)
    showcase = await siteApi.addWorks(images.slice(from, from + AT_A_TIME), tab)

  return showcase
}
