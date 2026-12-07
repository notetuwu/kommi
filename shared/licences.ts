/** What a client may do with a finished piece, as the artist wrote it. */
export interface Licence {
  id: number
  name: string
  body: string
  /** What it costs on top, as a fixed amount in cents. */
  price: number
  /** What it costs on top, as a share of the type's starting price, in percent. */
  percent: number
  /** Clients choose it themselves on the request form. Without this, only the artist gives it out. */
  offered: boolean
}

/** What a licence adds to a commission whose type starts at `base` cents. */
export const licenceAmount = (licence: Pick<Licence, 'price' | 'percent'>, base: number): number =>
  licence.price + Math.round((base * licence.percent) / 100)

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
