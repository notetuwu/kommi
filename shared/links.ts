/* The link buttons that go with the artist's "about" text: their socials, shop, tip jar and so on. */
import { LINK_BRAND_IDS } from './link-brands'

export * from './link-brands'

export interface SiteLink {
  label: string
  /** An http(s):// or mailto: address. */
  url: string
  /** The id of a built-in icon or of a site's logo (link-brands.ts), `own:<key>` for a picture the artist uploaded, or '' for the plain link icon. */
  icon: string
}

/** The built-in icons that are not a site's logo, in the order the picker shows them. */
export const LINK_ICONS = [
  'link',
  'globe',
  'mail',
  'at',
  'shop',
  'store',
  'gift',
  'heart',
  'support',
  'coffee',
  'video',
  'tv',
  'play',
  'camera',
  'image',
  'music',
  'headphones',
  'mic',
  'radio',
  'chat',
  'messages',
  'send',
  'users',
  'palette',
  'brush',
  'pen',
  'book',
  'news',
  'rss',
  'calendar',
  'star',
  'sparkles',
  'gamepad',
  'cat',
] as const

export type LinkIcon = (typeof LINK_ICONS)[number]

export const MAX_LINKS = 12

/** The key of the artist's own picture for a link, or '' when it uses a built-in icon. */
export const ownIconKey = (icon: string): string => (icon.startsWith('own:') ? icon.slice(4) : '')

const OWN_ICON = /^own:[a-f0-9]{16}$/
const EMAIL = /^[^\s@/:?#]+@[^\s@/:?#]+\.[^\s@/:?#]+$/
/** Starts with a scheme of its own, such as javascript: or ftp: (but not a host with a port, like example.com:8080). */
const OTHER_SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d)/i

/** A web address, as long as it has a real-looking host. */
function webAddress(value: string): string {
  try {
    const url = new URL(value)
    const fine = (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.')

    return fine ? value : ''
  } catch {
    return ''
  }
}

/**
 * The address as a link can use it: http(s):// and mailto: as they are, "example.com/me" as https://,
 * "me@example.com" as mailto:. Anything else, such as javascript:, is ''.
 */
export function linkAddress(input: unknown): string {
  const value = typeof input === 'string' ? input.trim().replace(/\s+/g, '').replace(/^\/\//, '') : ''
  if (!value || value.length > 500) return ''

  if (/^mailto:/i.test(value)) return EMAIL.test(value.slice(7)) ? `mailto:${value.slice(7)}` : ''
  if (/^https?:\/\//i.test(value)) return webAddress(value)
  if (EMAIL.test(value)) return `mailto:${value}`
  if (OTHER_SCHEME.test(value)) return ''

  return webAddress(`https://${value}`)
}

/** What a button says when the artist gave it no words: the address without its scheme. */
const shortAddress = (url: string) => url.replace(/^(https?:\/\/|mailto:)/i, '').replace(/\/$/, '')

const linkIcon = (value: unknown): string => {
  if (typeof value !== 'string') return ''
  const builtIn = (LINK_ICONS as readonly string[]).includes(value) || LINK_BRAND_IDS.includes(value)
  if (builtIn || OWN_ICON.test(value)) return value

  return ''
}

/** Whatever was sent, as a valid list of links. Links without a usable address are dropped. */
export function cleanLinks(input: unknown): SiteLink[] {
  const links: SiteLink[] = []

  for (const entry of Array.isArray(input) ? input : []) {
    const data = (entry && typeof entry === 'object' ? entry : {}) as Record<string, unknown>
    const url = linkAddress(data.url)
    if (!url) continue

    const label = typeof data.label === 'string' ? data.label.replace(/\s+/g, ' ').trim() : ''
    links.push({ label: (label || shortAddress(url)).slice(0, 40), url, icon: linkIcon(data.icon) })
  }

  return links.slice(0, MAX_LINKS)
}
