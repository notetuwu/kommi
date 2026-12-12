import type { SetupInput } from '../../shared/schemas/account'
import type { AskExtraInput } from '../../shared/schemas/extras'
import type { RequestInput, WithImages } from '../../shared/schemas/request'
import type { ClientReviewInput } from '../../shared/schemas/showcase'
import type { ApprovalInput } from '../../shared/schemas/track'
import type { JoinWaitlistInput } from '../../shared/schemas/waitlist'
import { client, send } from './client'

const { public: open } = client
const track = open.track[':code']

/** What visitors and clients can do without logging in. */
export const publicApi = {
  site: () => send(open.site.$get()),
  gallery: () => send(open.gallery.$get()),
  emotes: () => send(open.emotes.$get()),
  setupCheck: (code: string) => send(open.setup.check.$post({ json: { code } })),
  setup: (input: SetupInput) => send(open.setup.$post({ json: input })),
  submitRequest: (form: WithImages<RequestInput>) => send(open.requests.$post({ form })),
  confirmRequest: (token: string) => send(open.requests.confirm[':token'].$post({ param: { token } })),
  joinWaitlist: (input: JoinWaitlistInput) => send(open.waitlist.$post({ json: input })),
  confirmWaitlist: (token: string) => send(open.waitlist.confirm[':token'].$post({ param: { token } })),
  heldTurn: (token: string) => send(open.waitlist.turn[':token'].$get({ param: { token } })),
  leaveWaitlist: (token: string) => send(open.waitlist.leave[':token'].$post({ param: { token } })),
  lookup: (contact: string) => send(open.lookup.$post({ json: { contact } })),
  clientPage: (token: string) => send(open.client[':token'].$get({ param: { token } })),
  invite: (token: string) => send(open.invite[':token'].$get({ param: { token } })),
  acceptInvite: (token: string, password: string) =>
    send(open.invite[':token'].$post({ param: { token }, json: { password } })),

  track: (code: string) => send(track.$get({ param: { code } })),
  trackPulse: (code: string) => send(track.pulse.$get({ param: { code } })).then((answer) => answer.pulse),
  sendMessage: (code: string, message: string, images: File[]) =>
    send(track.messages.$post({ param: { code }, form: { message, images } })),
  answerApproval: (code: string, updateId: number, input: ApprovalInput) =>
    send(track.updates[':updateId'].approval.$post({ param: { code, updateId: String(updateId) }, json: input })),
  askExtra: (code: string, input: AskExtraInput) => send(track.extras.$post({ param: { code }, json: input })),
  stream: (token: string) => send(open.stream[':token'].$get({ param: { token } })),
  rights: (code: string) => send(open.rights[':code'].$get({ param: { code } })),
  showNames: (code: string, show: boolean) => send(track.rights.$post({ param: { code }, json: { show } })),
  submitReview: (code: string, input: ClientReviewInput) => send(track.review.$post({ param: { code }, json: input })),
  paypalCreate: (code: string, amount: number, tip = 0) =>
    send(track.paypal.orders.$post({ param: { code }, json: { amount, tip } })),
  paypalCapture: (code: string, orderId: string) =>
    send(track.paypal.orders[':orderId'].capture.$post({ param: { code, orderId } })),
  /** Starts a card payment; the answer says where to send the client. */
  payByCard: (code: string, amount: number, tip = 0) =>
    send(track.stripe.$post({ param: { code }, json: { amount, tip } })),
  confirmCard: (code: string, sessionId: string) =>
    send(track.stripe[':sessionId'].$post({ param: { code, sessionId } })),
}
