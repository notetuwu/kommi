import { Hono } from 'hono'
import { takesRequests } from '../away'
import { getSettings } from '../settings'
import { availability } from '../slots'

/** Rough width of a text at 11px, enough to size the two halves of the badge. */
const width = (text: string) =>
  Math.round(
    [...text].reduce(
      (sum, ch) => sum + (/[il.·: ]/.test(ch) ? 3.6 : /[mwMW]/.test(ch) ? 9.6 : /[A-Z0-9]/.test(ch) ? 7.4 : 6.4),
      0,
    ),
  ) + 18

/** Whether commissions can be asked for right now, in a few fixed words: "open · 2 slots left", "full", "closed". */
export function openState(settings = getSettings()) {
  const { slotsLeft, full, types } = availability(settings)
  // The smallest number that is true: over the whole site, or summed over the types when each has a limit.
  const perType =
    types.length > 0 && types.every((t) => t.slotsLeft !== null)
      ? types.reduce((sum, t) => sum + (t.slotsLeft ?? 0), 0)
      : null
  const left = slotsLeft !== null && perType !== null ? Math.min(slotsLeft, perType) : (slotsLeft ?? perType)

  const taking = takesRequests(settings)
  const state = !taking
    ? 'closed'
    : full
      ? 'full'
      : left === null
        ? 'open'
        : `open · ${left} ${left === 1 ? 'slot' : 'slots'} left`
  return { open: taking && !full, state }
}

/**
 * A small picture saying whether commissions are open, for the artist's other pages and profiles.
 * It holds nothing but fixed words and numbers, so nothing typed into the site can end up inside it.
 */
export const badgeApi = new Hono().get('/public/badge.svg', (c) => {
  const settings = getSettings()
  const { open, state } = openState(settings)
  const label = 'commissions'
  const colour = open ? (/^#[0-9a-fA-F]{6}$/.test(settings.accent) ? settings.accent : '#3f8f6b') : '#77717e'
  const [a, b] = [width(label), width(state)]
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${a + b}" height="22" role="img" aria-label="${label}: ${state}">
<title>${label}: ${state}</title>
<clipPath id="r"><rect width="${a + b}" height="22" rx="11"/></clipPath>
<g clip-path="url(#r)"><rect width="${a}" height="22" fill="#2b2730"/><rect x="${a}" width="${b}" height="22" fill="${colour}"/></g>
<g fill="#fff" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle">
<text x="${a / 2 + 2}" y="15">${label}</text><text x="${a + b / 2 - 2}" y="15" font-weight="bold">${state}</text>
</g></svg>`
  return c.body(svg, 200, {
    'Content-Type': 'image/svg+xml; charset=utf-8',
    // A few minutes old at most, and other sites are allowed to show it.
    'Cache-Control': 'public, max-age=300',
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Access-Control-Allow-Origin': '*',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
  })
})
