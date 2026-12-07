import { z } from 'zod'
import { requestSchema } from '../../../shared/schemas/request'

/** What the request form holds while it is filled in; turned into what the server takes when sent. */
export const schema = requestSchema.omit({ addons: true, terms: true, captcha: true, answers: true }).extend({
  typeId: z.string(),
  /** How many of each extra are wanted, by its id. */
  picked: z.record(z.string(), z.number()),
  accepted: z.boolean(),
})

/** The form before anything is typed, with the type that was picked on the home page, if any. */
export const emptyForm = (typeId: string) => ({
  name: '',
  contact: '',
  title: '',
  description: '',
  refs: '',
  address: '',
  website: '',
  typeId,
  picked: {} as Record<string, number>,
  accepted: false,
})
