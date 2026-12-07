/* Why a request or a place on the waitlist looks suspicious. Worked out by the server
   (server/requests/suspicion.ts) and shown to the artist as a hint, never to visitors. A flag decides
   nothing by itself: the artist looks, and deletes and blocks with one click if it is spam. */

export const FLAGS = {
  network: 'Several came from the same network within a day',
  throwaway: 'A throwaway email address',
  links: 'Several links in the description',
  copy: 'The same text as another request',
  fast: 'Sent within seconds of opening the form',
  direct: 'Not sent through the form on your page',
} as const

export type Flag = keyof typeof FLAGS

/** Whatever was stored, as known flags. */
export function storedFlags(value: unknown): Flag[] {
  try {
    const list: unknown = typeof value === 'string' ? JSON.parse(value) : value
    return Array.isArray(list) ? list.filter((flag): flag is Flag => typeof flag === 'string' && flag in FLAGS) : []
  } catch {
    return []
  }
}
