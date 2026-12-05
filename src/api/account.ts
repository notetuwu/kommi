import type { ChangePasswordInput, LoginInput } from '../../shared/schemas/account'
import type {
  CaptchaConnectionInput,
  EmailConnectionInput,
  PaypalConnectionInput,
} from '../../shared/schemas/connections'
import { client, send } from './client'

const { admin } = client
const user = admin.users[':id']
const id = (value: number) => ({ id: String(value) })

/** Logging in, the artist's own account, the other accounts, and the connection keys. */
export const accountApi = {
  login: (input: LoginInput) => send(admin.login.$post({ json: input })),
  logout: () => send(admin.logout.$post()),
  logoutAll: () => send(admin['logout-all'].$post()),
  me: () => send(admin.me.$get()),
  changePassword: (input: ChangePasswordInput) => send(admin.password.$post({ json: input })),
  twoFactorSetup: () => send(admin['2fa'].setup.$post()),
  twoFactorEnable: (code: string) => send(admin['2fa'].enable.$post({ json: { code } })),
  twoFactorDisable: (code: string) => send(admin['2fa'].disable.$post({ json: { code } })),

  accounts: () => send(admin.users.$get()),
  addAccount: (username: string) => send(admin.users.$post({ json: { username } })),
  newPasswordLink: (userId: number) => send(user.invite.$post({ param: id(userId) })),
  resetTwoFactor: (userId: number) => send(user['reset-2fa'].$post({ param: id(userId) })),
  removeAccount: (userId: number) => send(user.$delete({ param: id(userId) })),
  setOwner: ({ userId, owner }: { userId: number; owner: boolean }) =>
    send(owner ? user.owner.$put({ param: id(userId) }) : user.owner.$delete({ param: id(userId) })),

  connections: () => send(admin.connections.$get()),
  saveEmail: (input: EmailConnectionInput) => send(admin.connections.email.$put({ json: input })),
  savePaypal: (input: PaypalConnectionInput) => send(admin.connections.paypal.$put({ json: input })),
  saveStripe: (input: { secret: string }) => send(admin.connections.stripe.$put({ json: input })),
  saveCaptcha: (input: CaptchaConnectionInput) => send(admin.connections.captcha.$put({ json: input })),
  saveDiscord: (url: string) => send(admin.connections.discord.$put({ json: { url } })),
  disconnect: (name: 'email' | 'paypal' | 'stripe' | 'captcha' | 'discord') =>
    send(admin.connections[':name'].$delete({ param: { name } })),
}
