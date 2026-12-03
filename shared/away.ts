/** Time off: shown on the public pages from when it is entered until it is over. */
export interface Away {
  /** First and last day, as YYYY-MM-DD. */
  from: string
  to: string
  message: string
  /** Requests can still be sent during it. */
  requests: boolean
}

/** How many days it lasts, counting the first and the last. */
export const awayDays = (away: Pick<Away, 'from' | 'to'>): number =>
  Math.round((Date.parse(away.to) - Date.parse(away.from)) / 86_400_000) + 1

export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10)
