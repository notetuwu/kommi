/** What a client may do with a finished piece, as the artist wrote it. */
export interface Licence {
  id: number
  name: string
  body: string
}

/** The licence a commission has, as it read when it was picked. */
export interface LicenceOnCommission {
  name: string
  body: string
  /** The secret part of the address of its public page. */
  code: string
  /** The client agreed to have their name and the title on that page. */
  showNames: boolean
}

/** The public page that says what may be done with a piece. */
export interface RightsPage {
  artist: string
  name: string
  body: string
  typeName: string
  /** When it was commissioned. */
  date: string
  title: string | null
  clientName: string | null
}
