import { z } from 'zod'
import { isoDate } from './common'

const TIME = 'Enter the time in hours and minutes, up to 24 hours.'
const minutes = z
  .number(TIME)
  .int(TIME)
  .min(1, TIME)
  .max(24 * 60, TIME)

/** Time typed in by hand. */
export const workSchema = z.object({ minutes, date: isoDate('Date') })
export type WorkInput = z.input<typeof workSchema>

export const editWorkSchema = z.object({ minutes })
