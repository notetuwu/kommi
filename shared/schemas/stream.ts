import { z } from 'zod'
import { STATUSES } from '../status'
import { ANIMATIONS, BLOCK_KINDS, QUEUE_SOURCES } from '../stream'
import { line, paragraphs, requiredLine } from './common'

/** A number that is pulled into its range; anything that is not a number becomes the standard. */
const range = (min: number, max: number, standard: number) =>
  z
    .number()
    .catch(standard)
    .transform((value) => Math.min(max, Math.max(min, Math.round(value))))

const colour = (standard: string) =>
  z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .catch(standard)

const flag = z.boolean().catch(false)

const blockSchema = z.object({
  id: z.string().regex(/^[a-z0-9]{1,20}$/),
  kind: z.enum(BLOCK_KINDS),
  name: line(40),
  group: z
    .string()
    .regex(/^[a-z0-9]{0,20}$/)
    .catch(''),
  locked: flag,
  x: range(-3840, 3840, 0),
  y: range(-3840, 3840, 0),
  w: range(10, 3840, 400),
  h: range(10, 3840, 100),
  text: paragraphs(1000),
  // Only what a font name is made of, as it ends up in a style.
  font: z
    .string()
    .max(60)
    .regex(/^[\p{L}\p{N} _-]*$/u)
    .catch(''),
  size: range(8, 400, 40),
  weight: range(100, 900, 600),
  align: z.enum(['left', 'center', 'right']).catch('left'),
  valign: z.enum(['top', 'middle', 'bottom']).catch('middle'),
  color: colour('#ffffff'),
  accent: colour('#b8456b'),
  background: colour('#151218'),
  backgroundAlpha: range(0, 100, 0),
  border: range(0, 40, 0),
  borderColor: colour('#ffffff'),
  radius: range(0, 500, 0),
  padding: range(0, 200, 0),
  shadow: flag,
  opacity: range(0, 100, 100),
  animation: z.enum(ANIMATIONS).catch('none'),
  steps: flag,
  source: z.enum(QUEUE_SOURCES).catch('all'),
  left: line(80),
  right: line(80),
  count: range(1, 20, 5),
  cover: flag,
  picture: z
    .string()
    .regex(/^[a-f0-9]{32}$/)
    .catch(''),
  link: line(300),
})

export const streamLayoutSchema = z.object({
  name: requiredLine(60, 'Give the layout a name.'),
  width: range(200, 3840, 1920),
  height: range(200, 3840, 1080),
  groups: z
    .array(z.object({ id: z.string().regex(/^[a-z0-9]{1,20}$/), name: line(40) }))
    .max(40)
    .default([]),
  blocks: z.array(blockSchema).max(40, 'There can be up to 40 blocks.'),
  css: paragraphs(8000),
  words: z.partialRecord(z.enum(STATUSES), line(40)).default({}),
})

export type StreamLayoutInput = z.input<typeof streamLayoutSchema>

const ids = z.array(z.number().int().positive()).max(500)

export const streamQueueSchema = z.object({ order: ids, hidden: ids })
export const streamCurrentSchema = z.object({ commissionId: z.number().int().positive().nullable() })
export const streamShowSchema = z.object({ show: z.boolean() })
