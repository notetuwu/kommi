import type { Status } from './status'

/** The shapes a layout usually has. */
export const STREAM_FORMATS = [
  { name: 'Widescreen (Twitch, YouTube)', width: 1920, height: 1080 },
  { name: 'Phone (TikTok, Shorts)', width: 1080, height: 1920 },
  { name: 'Square', width: 1080, height: 1080 },
] as const

export const BLOCK_KINDS = ['text', 'progress', 'queue', 'preview', 'picture', 'qr', 'box'] as const
export type BlockKind = (typeof BLOCK_KINDS)[number]
/** What a queue block lists: every open commission, only some of them, or lines the artist typed. */
export const QUEUE_SOURCES = ['all', 'waiting', 'started', 'own'] as const
export const ANIMATIONS = ['none', 'fade', 'slide', 'pulse', 'float'] as const

/** One thing on the canvas. Every kind has all the fields, and uses the ones that make sense for it. */
export interface StreamBlock {
  id: string
  kind: BlockKind
  /** The artist's own name for it, in the list of blocks. */
  name: string
  /** Blocks with the same one are selected and moved together; empty for none. */
  group: string
  /** Cannot be taken hold of on the canvas, such as a background. */
  locked: boolean
  x: number
  y: number
  w: number
  h: number
  /** For text; may hold live values such as {title}. */
  text: string
  font: string
  size: number
  weight: number
  align: 'left' | 'center' | 'right'
  valign: 'top' | 'middle' | 'bottom'
  color: string
  /** The filled part of progress, and the highlight in the queue. */
  accent: string
  background: string
  /** How solid the background is, in percent. */
  backgroundAlpha: number
  border: number
  borderColor: string
  radius: number
  padding: number
  shadow: boolean
  /** How solid the whole block is, in percent. */
  opacity: number
  animation: (typeof ANIMATIONS)[number]
  /** Progress as a bar or as steps. */
  steps: boolean
  /** What the queue lists, and what each line of it says on the left and on the right. */
  source: (typeof QUEUE_SOURCES)[number]
  left: string
  right: string
  /** How many entries the queue shows. */
  count: number
  /** Pictures fill the block (and are cut off), or fit inside it. */
  cover: boolean
  /** The stored name of an uploaded picture. */
  picture: string
  /** Where a QR code leads; empty for the request form. */
  link: string
}

export interface StreamLayout {
  width: number
  height: number
  /** The names of groups. */
  groups: { id: string; name: string }[]
  blocks: StreamBlock[]
  /** The artist's own words for the stages. */
  words: Partial<Record<Status, string>>
  /** The artist's own style rules, for anything the settings do not cover. */
  css: string
}

export interface StreamLayoutEntry extends StreamLayout {
  id: number
  name: string
  token: string
}

/** One commission in the queue. Title and client are the type where they may not be shown. */
export interface StreamQueueEntry {
  title: string
  client: string
  typeName: string
  status: Status
  current: boolean
}

/** Which commissions are in the queue, and in which order. */
export interface StreamQueue {
  /** Ids, first one first. Any others follow in the order they were accepted. */
  order: number[]
  hidden: number[]
}

/** What the live values are filled from. Names, titles and pictures only of commissions the artist allowed. */
export interface StreamData {
  artist: string
  open: boolean
  slotsLeft: number | null
  site: string
  current: {
    title: string
    client: string
    typeName: string
    status: Status
    /** The newest preview picture. */
    previewId: number | null
  } | null
  queue: StreamQueueEntry[]
  /** The artist's own words for the stages, from the layout. */
  words?: Partial<Record<Status, string>>
  /** The stages the site uses, in order, and the names it gives them (Settings -> General -> Stages). */
  stages?: Status[]
  names?: Partial<Record<Status, string>>
}

export interface StreamAdmin {
  layouts: StreamLayoutEntry[]
  /** The commission picked as the current piece; null picks the one worked on last. */
  currentId: number | null
  /** Why there is a preview picture, or none: nothing started, details hidden, or no picture posted. */
  preview: 'ok' | 'nothing' | 'hidden' | 'empty'
  /** The one on stream right now, with its real title. */
  showing: { id: number; title: string } | null
  queue: StreamQueue
  data: StreamData
}

/** The values a line of the queue can hold. */
export const QUEUE_VALUES: Record<string, string> = {
  place: 'place in the queue',
  title: 'title',
  client: "client's first name",
  type: 'commission type',
  status: 'stage it is at',
}

/** The live values, for the list in the editor. */
export const STREAM_VALUES: Record<string, string> = {
  title: 'title of the current piece',
  client: "the client's first name",
  type: 'commission type',
  status: 'stage it is at',
  percent: 'how far it is, in percent',
  artist: 'your artist name',
  open: 'open or closed',
  slots: 'free slots',
  queue: 'how many are in the queue',
  site: 'address of your site',
}
