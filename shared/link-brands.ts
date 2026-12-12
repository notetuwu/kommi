/* The sites artists link to most, each with its logo as a built-in icon for a link button. */

/** The id the settings store, and the hosts whose links get this logo by themselves. */
export const LINK_BRANDS = [
  { id: 'x', hosts: ['x.com', 'twitter.com'] },
  { id: 'bluesky', hosts: ['bsky.app'] },
  { id: 'instagram', hosts: ['instagram.com'] },
  { id: 'threads', hosts: ['threads.net', 'threads.com'] },
  { id: 'tiktok', hosts: ['tiktok.com'] },
  { id: 'youtube', hosts: ['youtube.com', 'youtu.be'] },
  { id: 'twitch', hosts: ['twitch.tv'] },
  { id: 'kick', hosts: ['kick.com'] },
  { id: 'discord', hosts: ['discord.gg', 'discord.com'] },
  { id: 'linktree', hosts: ['linktr.ee'] },
  { id: 'carrd', hosts: ['carrd.co'] },
  { id: 'kofi', hosts: ['ko-fi.com'] },
  { id: 'patreon', hosts: ['patreon.com'] },
  { id: 'buymeacoffee', hosts: ['buymeacoffee.com'] },
  { id: 'paypal', hosts: ['paypal.com', 'paypal.me'] },
  { id: 'tumblr', hosts: ['tumblr.com'] },
  { id: 'mastodon', hosts: ['mastodon.social', 'mastodon.art'] },
  { id: 'facebook', hosts: ['facebook.com'] },
  { id: 'pinterest', hosts: ['pinterest.com'] },
  { id: 'reddit', hosts: ['reddit.com'] },
  { id: 'telegram', hosts: ['t.me', 'telegram.me'] },
  { id: 'whatsapp', hosts: ['wa.me', 'whatsapp.com'] },
  { id: 'snapchat', hosts: ['snapchat.com'] },
  { id: 'artstation', hosts: ['artstation.com'] },
  { id: 'deviantart', hosts: ['deviantart.com'] },
  { id: 'furaffinity', hosts: ['furaffinity.net'] },
  { id: 'pixiv', hosts: ['pixiv.net'] },
  { id: 'newgrounds', hosts: ['newgrounds.com'] },
  { id: 'behance', hosts: ['behance.net'] },
  { id: 'etsy', hosts: ['etsy.com'] },
  { id: 'gumroad', hosts: ['gumroad.com'] },
  { id: 'redbubble', hosts: ['redbubble.com'] },
  { id: 'itchio', hosts: ['itch.io'] },
  { id: 'steam', hosts: ['steamcommunity.com', 'steampowered.com'] },
  { id: 'spotify', hosts: ['spotify.com'] },
  { id: 'soundcloud', hosts: ['soundcloud.com'] },
  { id: 'bandcamp', hosts: ['bandcamp.com'] },
  { id: 'github', hosts: ['github.com'] },
  { id: 'substack', hosts: ['substack.com'] },
] as const

export type LinkBrand = (typeof LINK_BRANDS)[number]['id']

export const LINK_BRAND_IDS: readonly string[] = LINK_BRANDS.map((brand) => brand.id)

/** The site an address leads to, when it is one with a logo here: "instagram.com/me" is 'instagram'. '' otherwise. */
export function brandOf(address: string): LinkBrand | '' {
  const host = address
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^www\./, '')
    .split(/[/?#:]/)[0]

  const brand = LINK_BRANDS.find(({ hosts }) => hosts.some((known) => host === known || host.endsWith(`.${known}`)))

  return brand?.id ?? ''
}
