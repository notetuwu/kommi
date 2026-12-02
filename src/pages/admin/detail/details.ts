import { z } from 'zod'
import { editCommissionSchema } from '../../../../shared/schemas/commission'
import type { CommissionDetail } from '../../../../shared/types'
import { optionalDate, optionalMoneyText, wholeText } from '../../../forms'
import { fromCents } from '../../../lib'

const { title, clientName, clientContact, typeName, description, refs, privateNotes } = editCommissionSchema.shape

/** What is typed into the details form, and what it becomes for the server. */
export const detailsSchema = z.object({
  title: title.unwrap(),
  clientName: clientName.unwrap(),
  clientContact: clientContact.unwrap(),
  typeName: typeName.unwrap(),
  description: description.unwrap(),
  refs: refs.unwrap(),
  privateNotes: privateNotes.unwrap(),
  price: optionalMoneyText(),
  dueDate: optionalDate,
  /** Empty follows the site's standard. */
  deposit: optionalMoneyText('Enter the deposit as a number, like 20 or 22.50.'),
  revisions: wholeText(20, 'Enter the rounds of changes as a whole number.'),
})

export const toForm = (c: CommissionDetail) => ({
  title: c.title,
  clientName: c.clientName,
  clientContact: c.clientContact,
  typeName: c.typeName,
  description: c.description,
  refs: c.refs,
  price: fromCents(c.price),
  dueDate: c.dueDate ?? '',
  privateNotes: c.privateNotes,
  deposit: fromCents(c.depositOwn),
  revisions: c.revisionsOwn === null ? '' : String(c.revisionsOwn),
})

/** Only http(s) links are ever made clickable. */
export const linksIn = (value: string): string[] => [...new Set(value.match(/https?:\/\/[^\s<>"']+/g))]

export function hostOf(link: string): string {
  try {
    return new URL(link).hostname.replace(/^www\./, '')
  } catch {
    return 'link'
  }
}
