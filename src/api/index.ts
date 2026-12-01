import type { EmailKey, EmailOverrides } from '../../shared/emails'
import type { Account, AdminOverview, Connections, EmailProvider, AdminSession, Block, ClientPage, CommissionDetail, CommissionType, PublicTrack, Showcase, SiteData, SiteSettings, Update } from '../../shared/types'
import { imageForm, request } from './http'
import type { CommissionInput, PaymentInput, RequestInput, ReviewInput, TypeInput } from './inputs'

export * from './files'
export { ApiError } from './http'
export type * from './inputs'

/** Every call the front end makes to the server. */
export const api = {
  site: () => request<SiteData>('GET', '/public/site'),
  setupCheck: (code: string) => request<{ ok: true }>('POST', '/public/setup/check', { code }),
  setup: (input: { code: string; username: string; password: string; artistName: string; tagline: string; currency: string; accent: string }) =>
    request<{ ok: true }>('POST', '/public/setup', input),
  submitRequest: ({ typeId, ...fields }: RequestInput, images: File[]) =>
    request<{ code?: string; confirm?: boolean }>('POST', '/public/requests', imageForm(images, { ...fields, typeId: typeId === null ? '' : String(typeId) })),
  confirmRequest: (token: string) => request<{ code: string }>('POST', `/public/requests/confirm/${encodeURIComponent(token)}`, {}),
  submitReview: (code: string, input: ReviewInput) =>
    request<{ ok: true }>('POST', `/public/track/${encodeURIComponent(code)}/review`, input),
  clientPage: (token: string) => request<ClientPage>('GET', `/public/client/${encodeURIComponent(token)}`),
  sendMessage: (code: string, message: string, images: File[]) =>
    request<{ updates: Update[] }>('POST', `/public/track/${encodeURIComponent(code)}/messages`, imageForm(images, { message })),
  lookup: (contact: string) => request<{ sent: boolean; message: string }>('POST', '/public/lookup', { contact }),
  track: (code: string) => request<PublicTrack>('GET', `/public/track/${encodeURIComponent(code)}`),
  paypalCreate: (code: string, amount: number) =>
    request<{ id: string }>('POST', `/public/track/${encodeURIComponent(code)}/paypal/orders`, { amount }),
  paypalCapture: (code: string, orderId: string) =>
    request<PublicTrack>('POST', `/public/track/${encodeURIComponent(code)}/paypal/orders/${encodeURIComponent(orderId)}/capture`, {}),

  login: (username: string, password: string, code?: string) =>
    request<{ ok: true }>('POST', '/admin/login', { username, password, code }),
  changePassword: (current: string, next: string) => request<{ ok: true }>('POST', '/admin/password', { current, next }),
  accounts: () => request<Account[]>('GET', '/admin/users'),
  addAccount: (username: string) => request<{ accounts: Account[]; inviteToken: string }>('POST', '/admin/users', { username }),
  newPasswordLink: (id: number) => request<{ accounts: Account[]; inviteToken: string }>('POST', `/admin/users/${id}/invite`, {}),
  resetTwoFactor: (id: number) => request<Account[]>('POST', `/admin/users/${id}/reset-2fa`, {}),
  removeAccount: (id: number) => request<Account[]>('DELETE', `/admin/users/${id}`, {}),
  invite: (token: string) => request<{ username: string }>('GET', `/public/invite/${encodeURIComponent(token)}`),
  acceptInvite: (token: string, password: string) =>
    request<{ ok: true; username: string }>('POST', `/public/invite/${encodeURIComponent(token)}`, { password }),
  twoFactorSetup: () => request<{ secret: string; uri: string }>('POST', '/admin/2fa/setup', {}),
  twoFactorEnable: (code: string) => request<{ recoveryCodes: string[] }>('POST', '/admin/2fa/enable', { code }),
  twoFactorDisable: (code: string) => request<{ ok: true }>('POST', '/admin/2fa/disable', { code }),
  logout: () => request<{ ok: true }>('POST', '/admin/logout', {}),
  logoutAll: () => request<{ ok: true }>('POST', '/admin/logout-all', {}),
  me: () => request<AdminSession>('GET', '/admin/me'),

  overview: () => request<AdminOverview>('GET', '/admin/commissions'),
  commission: (id: number) => request<CommissionDetail>('GET', `/admin/commissions/${id}`),
  createCommission: (input: Partial<CommissionInput>) => request<CommissionDetail>('POST', '/admin/commissions', input),
  updateCommission: (id: number, input: Partial<CommissionInput>) =>
    request<CommissionDetail>('PATCH', `/admin/commissions/${id}`, input),
  deleteCommission: (id: number) => request<{ ok: true }>('DELETE', `/admin/commissions/${id}`, {}),
  deleteCommissions: (ids: number[], block: boolean) => request<{ deleted: number }>('POST', '/admin/commissions/bulk-delete', { ids, block }),
  blockSender: (id: number) => request<CommissionDetail>('POST', `/admin/commissions/${id}/block`, {}),
  blocks: () => request<Block[]>('GET', '/admin/blocks'),
  addBlock: (value: string) => request<Block[]>('POST', '/admin/blocks', { value }),
  removeBlock: (id: number) => request<Block[]>('DELETE', `/admin/blocks/${id}`, {}),
  emails: () => request<EmailOverrides>('GET', '/admin/emails'),
  saveEmails: (emails: EmailOverrides) => request<EmailOverrides>('PUT', '/admin/emails', emails),
  testEmail: (key: EmailKey, subject: string, body: string, to: string) => request<{ ok: true }>('POST', '/admin/emails/test', { key, subject, body, to }),
  addPayment: (id: number, input: PaymentInput) =>
    request<CommissionDetail>('POST', `/admin/commissions/${id}/payments`, input),
  deletePayment: (id: number, paymentId: number) =>
    request<CommissionDetail>('DELETE', `/admin/commissions/${id}/payments/${paymentId}`, {}),
  addUpdate: (id: number, message: string, images: File[], watermark: boolean) =>
    request<CommissionDetail>('POST', `/admin/commissions/${id}/updates`, imageForm(images, { message, watermark: watermark ? '1' : '0' })),
  deleteUpdate: (id: number, updateId: number) =>
    request<CommissionDetail>('DELETE', `/admin/commissions/${id}/updates/${updateId}`, {}),

  addAttachments: (id: number, images: File[]) =>
    request<CommissionDetail>('POST', `/admin/commissions/${id}/attachments`, imageForm(images)),
  linkClient: (id: number, clientId?: number) => request<CommissionDetail>('POST', `/admin/commissions/${id}/client`, { clientId }),
  unlinkClient: (id: number) => request<CommissionDetail>('DELETE', `/admin/commissions/${id}/client`, {}),
  deleteFinishedFile: (fileId: number) => request<CommissionDetail>('DELETE', `/admin/files/${fileId}`, {}),
  deleteAttachment: (attachmentId: number) => request<CommissionDetail>('DELETE', `/admin/attachments/${attachmentId}`, {}),

  showcase: () => request<Showcase>('GET', '/admin/showcase'),
  addWorks: (images: File[]) => request<Showcase>('POST', '/admin/works', imageForm(images)),
  updateWork: (id: number, title: string) => request<Showcase>('PATCH', `/admin/works/${id}`, { title }),
  deleteWork: (id: number) => request<Showcase>('DELETE', `/admin/works/${id}`, {}),
  addReview: (input: ReviewInput) => request<Showcase>('POST', '/admin/reviews', input),
  approveReview: (id: number, approved: boolean) => request<Showcase>('PATCH', `/admin/reviews/${id}`, { approved }),
  deleteReview: (id: number) => request<Showcase>('DELETE', `/admin/reviews/${id}`, {}),

  connections: () => request<Connections>('GET', '/admin/connections'),
  saveEmail: (input: { provider: EmailProvider; host: string; port: number; user: string; secret: string; from: string; notify: string }) =>
    request<Connections>('PUT', '/admin/connections/email', input),
  savePaypal: (input: { clientId: string; secret: string; sandbox: boolean }) => request<Connections>('PUT', '/admin/connections/paypal', input),
  saveCaptcha: (input: { siteKey: string; secret: string }) => request<Connections>('PUT', '/admin/connections/captcha', input),
  disconnect: (name: 'email' | 'paypal' | 'captcha') => request<Connections>('DELETE', `/admin/connections/${name}`, {}),

  uploadBackground: (image: File) => request<SiteSettings>('POST', '/admin/background', imageForm([image])),
  removeBackground: () => request<SiteSettings>('DELETE', '/admin/background', {}),
  saveSettings: (settings: SiteSettings) => request<SiteSettings>('PUT', '/admin/settings', settings),
  types: () => request<CommissionType[]>('GET', '/admin/types'),
  createType: (input: TypeInput) => request<CommissionType[]>('POST', '/admin/types', input),
  updateType: (id: number, input: TypeInput) => request<CommissionType[]>('PATCH', `/admin/types/${id}`, input),
  deleteType: (id: number) => request<CommissionType[]>('DELETE', `/admin/types/${id}`, {}),
}
