import { needsSetup } from '../accounts/users'
import { db } from '../core/db'
import type { Row } from '../core/http'
import { openState } from '../requests/badge.routes'
import { getSettings } from './settings'

const safe = (text: string) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`).replace(/\s+/g, ' ')

const meta = (key: 'name' | 'property', name: string, content: string) =>
  `<meta ${key}="${name}" content="${safe(content)}" />`

/**
 * The page with the tags that chat apps and social sites read to show a preview under a posted link:
 * the artist's name, the tagline, whether commissions are open, the newest gallery picture and the
 * accent colour. Every address gets the same ones, so a private tracking link gives nothing away.
 */
export function withPreview(page: string, origin: string): string {
  if (needsSetup()) return page
  const settings = getSettings()
  const title = `${settings.artistName} · Commissions`
  const description = [settings.tagline.trim(), `Commissions: ${openState(settings).state}.`].filter(Boolean).join(' ')
  const work = db
    .prepare('SELECT id, title, width, height FROM works WHERE example_of IS NULL ORDER BY id DESC LIMIT 1')
    .get() as Row | undefined

  const tags = [
    meta('name', 'description', description),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', settings.artistName),
    meta('property', 'og:title', title),
    meta('property', 'og:description', description),
    // Discord draws the stripe beside its preview in this colour.
    ...(/^#[0-9a-fA-F]{6}$/.test(settings.accent) ? [meta('name', 'theme-color', settings.accent)] : []),
  ]

  if (work) {
    tags.push(
      meta('property', 'og:image', `${origin}/api/public/works/${work.id}/image`),
      meta('property', 'og:image:type', 'image/webp'),
      meta('property', 'og:image:width', String(work.width)),
      meta('property', 'og:image:height', String(work.height)),
      meta('property', 'og:image:alt', String(work.title || title)),
      meta('name', 'twitter:card', 'summary_large_image'),
    )
  } else if (settings.look.icon) {
    tags.push(
      meta('property', 'og:image', `${origin}/api/public/icon/${settings.look.icon}`),
      meta('name', 'twitter:card', 'summary'),
    )
  }

  // Functions, so that a "$" typed into the settings is not read as part of a pattern.
  // The site's own icon, so the browser tab never shows the built-in one first.
  const icon = settings.look.icon ? `/api/public/icon/${settings.look.icon}` : ''
  const moving = settings.look.iconAnimated
  if (icon) {
    page = page.replace(
      /<link rel="icon"[^>]*>/,
      () =>
        `<link rel="icon" type="${moving ? 'image/gif' : 'image/png'}" href="${icon}${moving ? '/moving' : ''}" />\n    <link rel="apple-touch-icon" href="${icon}" />`,
    )
  }

  return page
    .replace(/<title>[^<]*<\/title>/, () => `<title>${safe(title)}</title>`)
    .replace('</head>', () => `  ${tags.join('\n    ')}\n  </head>`)
}
