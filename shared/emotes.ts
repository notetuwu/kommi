/** What the pages are sent: each emote's name and the id of its picture. */
export type EmoteMap = Record<string, string>

/** One connected 7TV emote set, as the settings show it. */
export interface EmoteSet {
  id: string
  name: string
  count: number
  /** When the list was last fetched from 7TV. */
  fetchedAt: string
  /**
   * The part of the year it is used in, as month and day ('12-01'), repeating every year. Both empty:
   * all year. A range may run over New Year (from '12-01' to '01-06').
   */
  from: string
  to: string
  /** In use today. */
  active: boolean
  emotes: EmoteMap
}

/** How many emotes of a set are used; 7TV's own limit per set is of this order. */
export const MAX_EMOTES = 1500
export const MAX_EMOTE_SETS = 8

/** Whether a set with these dates is used on a day ('MM-DD'). */
export function inSeason(from: string, to: string, day: string): boolean {
  if (!from && !to) return true
  const [start, end] = [from || '01-01', to || '12-31']

  return start <= end ? day >= start && day <= end : day >= start || day <= end
}
