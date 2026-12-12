import { z } from 'zod'
import { line, paragraphs, requiredLine } from './common'

/** Forms that carry pictures send them next to their text fields, under this name. */
export type WithImages<Fields> = Fields & { images?: File[] }

/** The text fields of the request form. Pictures travel with them as `images`. */
export const requestSchema = z.object({
  name: requiredLine(80, 'Please tell me your name.'),
  contact: requiredLine(160, 'Please add a way to contact you.'),
  title: line(120),
  description: paragraphs(4000).refine(
    (value) => value.length >= 10,
    'Please describe what you would like in a little more detail.',
  ),
  refs: paragraphs(2000),
  /** The id of the usage rights the client chose, where the artist offers a choice. */
  licence: line(12),
  /** The id of the chosen commission type; empty for "something else". */
  typeId: line(20),
  /** The link from a "your turn" email: the slot held for this person in the queue. */
  turn: line(80).optional(),
  /** When the form was opened, signed by the server: a form sent within seconds was not filled in by a person. */
  stamp: line(200).optional(),
  /** How many of each extra are wanted, as JSON: { [extra id]: quantity }. */
  addons: line(2000),
  /** What the client wrote about the extras that ask for details, as JSON: { "<extra id>": text }. */
  addonNotes: paragraphs(20_000),
  /** Other ways to reach the client besides their email address. */
  handles: line(500),
  /** A tip the client adds on top, in cents. */
  tip: line(12),
  /** Where to send it, for a type that ships a physical item. */
  address: paragraphs(500),
  /** Answers to the artist's own questions, as JSON: { [question id]: answer }. */
  answers: paragraphs(30_000),
  /** '1' once the terms are accepted and everything the artist asks to be confirmed is ticked. */
  terms: line(1),
  /** The token from the spam check, when the site uses one. */
  captcha: line(2048),
  /** Spam trap: people never see this field, so anything in it comes from a bot. */
  website: line(200),
})

export type RequestInput = z.input<typeof requestSchema>

/** A client's reply on their tracking page. */
export const messageSchema = z.object({ message: paragraphs(1500) })

/** The artist's update for the client. `approval` and `watermark` are '1' when switched on. */
export const updateSchema = z.object({ message: paragraphs(1000), approval: line(1), watermark: line(1) })
export type UpdateInput = z.input<typeof updateSchema>

/** Pictures for the gallery, with one title for all of them. */
/**
 * A picture for the portfolio, or with `exampleOf` (a type's id) an example of that commission type.
 * `tab` is the id of the gallery tab it goes in; examples never have one.
 */
export const workSchema = z.object({ title: line(120), exampleOf: line(12), tab: line(12) })

/** An upload that is only pictures. */
export const imagesSchema = z.looseObject({})
