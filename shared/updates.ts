/* The conversation on a commission: updates, the pictures, sound and video in them, and the marks clients make. */

/** What an artist's update asks of the client, and what they answered. */
export type Approval = 'pending' | 'approved' | 'changes'

/** A spot a client marked on a preview picture, with what to change there. */
export interface Pin {
  id: number
  imageId: number
  number: number
  /** Where it is: shares of the picture's width and height, from 0 to 1. */
  x: number
  y: number
  note: string
  /** Ticked off by the artist. */
  done: boolean
}

/** A sound or video file shared in an update. */
export interface UpdateMedia {
  id: number
  kind: 'audio' | 'video'
  name: string
}

export interface Update {
  id: number
  message: string
  createdAt: string
  /** Who wrote it: the artist's update, or the client's reply. */
  author: 'artist' | 'client'
  images: { id: number; width: number; height: number }[]
  /** Sound or video shared with it. */
  media: UpdateMedia[]
  /** Set when the update asks the client to approve what it shows. */
  approval: Approval | null
  /** What the client marked on the pictures when asking for changes. */
  pins: Pin[]
}
