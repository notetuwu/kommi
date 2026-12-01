export interface SiteSettings {
  artistName: string
  tagline: string
  bio: string
  contact: string
  terms: string
  open: boolean
  showQueue: boolean
  currency: string
  accent: string
  /** Email clients (when their contact is an email address) as their commission moves along. */
  notifyClients: boolean
  /** New requests must be confirmed from the client's inbox before they reach the artist. Needs email set up. */
  confirmRequests: boolean
  /** PayPal.me username. When set, tracking pages show a pay link (PayPal Checkout, when set up, replaces it). */
  paypalMe: string
  /** Text stamped across preview images in updates. Empty means the artist name. */
  watermarkText: string
}

export const DEFAULT_SETTINGS: SiteSettings = {
  artistName: 'Your name',
  tagline: 'Custom illustrations, drawn with care.',
  bio: '',
  contact: '',
  terms: '',
  open: true,
  showQueue: true,
  currency: 'USD',
  accent: '#b8456b',
  notifyClients: true,
  confirmRequests: true,
  paypalMe: '',
  watermarkText: '',
}
