import type { EditCommissionInput, NewCommissionInput, PaymentInput } from '../../shared/schemas/commission'
import type { AddExtraInput } from '../../shared/schemas/extras'
import type { UpdateInput, WithImages } from '../../shared/schemas/request'
import type { WorkInput } from '../../shared/schemas/work'
import { client, send } from './client'

const { admin } = client
const one = admin.commissions[':id']
const id = (value: number) => ({ id: String(value) })

/** The dashboard: commissions, their payments, updates, pictures and client pages. */
export const commissionApi = {
  overview: () => send(admin.commissions.$get()),
  commission: (commissionId: number) => send(one.$get({ param: id(commissionId) })),
  commissionPulse: (commissionId: number) =>
    send(one.pulse.$get({ param: id(commissionId) })).then((answer) => answer.pulse),
  createCommission: (input: NewCommissionInput) => send(admin.commissions.$post({ json: input })),
  updateCommission: (commissionId: number, input: EditCommissionInput) =>
    send(one.$patch({ param: id(commissionId), json: input })),
  deleteCommission: (commissionId: number) => send(one.$delete({ param: id(commissionId) })),
  deleteCommissions: (ids: number[], block: boolean) =>
    send(admin.commissions['bulk-delete'].$post({ json: { ids, block } })),
  blockSender: (commissionId: number) => send(one.block.$post({ param: id(commissionId) })),

  addPayment: (commissionId: number, input: PaymentInput) =>
    send(one.payments.$post({ param: id(commissionId), json: input })),
  deletePayment: (commissionId: number, paymentId: number) =>
    send(one.payments[':paymentId'].$delete({ param: { ...id(commissionId), paymentId: String(paymentId) } })),
  fittingExtras: (commissionId: number) => send(one.extras.$get({ param: id(commissionId) })),
  addExtra: (commissionId: number, input: AddExtraInput) =>
    send(one.extras.$post({ param: id(commissionId), json: input })),
  removeExtra: (commissionId: number, index: number, name: string) =>
    send(one.extras[':index'].$delete({ param: { ...id(commissionId), index: String(index) }, json: { name } })),
  answerExtra: (commissionId: number, requestId: number, accept: boolean) =>
    send(
      one['extra-requests'][':requestId'].$post({
        param: { ...id(commissionId), requestId: String(requestId) },
        json: { accept },
      }),
    ),
  addUpdate: (commissionId: number, form: WithImages<UpdateInput>) =>
    send(one.updates.$post({ param: id(commissionId), form })),
  deleteUpdate: (commissionId: number, updateId: number) =>
    send(one.updates[':updateId'].$delete({ param: { ...id(commissionId), updateId: String(updateId) } })),

  tickPin: (commissionId: number, pinId: number, done: boolean) =>
    send(one.pins[':pinId'].$patch({ param: { ...id(commissionId), pinId: String(pinId) }, json: { done } })),

  pickLicence: (commissionId: number, licenceId: number | null) =>
    send(one.licence.$put({ param: id(commissionId), json: { licenceId } })),
  timer: () => send(admin.timer.$get()),
  startTimer: (commissionId: number) => send(one.timer.$post({ param: id(commissionId) })),
  stopTimer: () => send(admin.timer.stop.$post()),
  addWork: (commissionId: number, input: WorkInput) => send(one.work.$post({ param: id(commissionId), json: input })),
  editWork: (commissionId: number, workId: number, minutes: number) =>
    send(one.work[':workId'].$patch({ param: { ...id(commissionId), workId: String(workId) }, json: { minutes } })),
  deleteTime: (commissionId: number, workId: number) =>
    send(one.work[':workId'].$delete({ param: { ...id(commissionId), workId: String(workId) } })),

  addAttachments: (commissionId: number, images: File[]) =>
    send(one.attachments.$post({ param: id(commissionId), form: { images } })),
  deleteAttachment: (attachmentId: number) => send(admin.attachments[':id'].$delete({ param: id(attachmentId) })),
  deleteFinishedFile: (fileId: number) => send(admin.files[':id'].$delete({ param: id(fileId) })),
  linkClient: (commissionId: number, clientId?: number) =>
    send(one.client.$post({ param: id(commissionId), json: { clientId } })),
  unlinkClient: (commissionId: number) => send(one.client.$delete({ param: id(commissionId) })),

  blocks: () => send(admin.blocks.$get()),
  addBlock: (value: string) => send(admin.blocks.$post({ json: { value } })),
  removeBlock: (blockId: number) => send(admin.blocks[':id'].$delete({ param: id(blockId) })),

  income: (year?: number) => send(admin.income.$get({ query: { year: year ? String(year) : undefined } })),
  receiptNote: () => send(admin['receipt-note'].$get()),
  saveReceiptNote: (note: string) => send(admin['receipt-note'].$put({ json: { note } })),
}
