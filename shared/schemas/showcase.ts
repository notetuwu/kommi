import { z } from 'zod'
import { line, paragraphs, requiredLine } from './common'

const rating = (message: string) => z.coerce.number(message).int(message).min(1, message).max(5, message)

/** A review the artist adds themselves. */
export const newReviewSchema = z.object({
  author: requiredLine(60, 'Who is the review from?'),
  body: paragraphs(800).refine((value) => value.length > 0, 'Write the review text.'),
  rating: rating('Pick a rating from 1 to 5.'),
})

export type NewReviewInput = z.input<typeof newReviewSchema>

/** A review a client leaves from their tracking page. */
export const clientReviewSchema = z.object({
  body: paragraphs(800).refine((value) => value.length >= 5, 'Please write a few words.'),
  /** Left empty, the client's first name is used. */
  author: line(60),
  rating: rating('Please pick a rating from 1 to 5.'),
})

export type ClientReviewInput = z.input<typeof clientReviewSchema>

export const approveReviewSchema = z.object({ approved: z.boolean().optional() })

export const workTitleSchema = z.object({ title: line(120) })

/** A piece of the portfolio: "w12" for a picture, "m3" for a recording or video. */
const pieceKey = z.string().regex(/^[wm]\d{1,9}$/)

/** The portfolio in its new order. */
export const showcaseOrderSchema = z.object({ order: z.array(pieceKey).max(2000) })
/** One piece moved to just before another, or with `after` to just behind it. */
export const movePieceSchema = z.object({ key: pieceKey, target: pieceKey, after: z.boolean() })
/** Starring a piece for the top of the home page, or not. */
export const featuredSchema = z.object({ key: pieceKey, featured: z.boolean() })

/** How many tabs the gallery can have. */
export const MAX_GALLERY_TABS = 12
/** The name of a gallery tab, such as "Fanart". */
export const galleryTabSchema = z.object({ name: requiredLine(30, 'Give the tab a name.') })
/** The gallery tabs in their new order, by id. */
export const galleryTabOrderSchema = z.object({ order: z.array(z.number().int()).max(50) })
/** Deleting a tab: with `pieces=delete` its pictures, recordings and videos go with it. */
export const deleteTabQuerySchema = z.object({ pieces: z.string().optional() })
/** Putting a piece into a tab, or (with null) into none. */
export const pieceTabSchema = z.object({ key: pieceKey, tab: z.number().int().nullable() })
