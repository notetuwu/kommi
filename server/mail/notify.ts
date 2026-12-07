// What the artist is told about: new requests, messages, payments, reviews. Each goes to their
// email address and, when one is connected, to a Discord channel.

import { discordConfig } from '../core/secrets'
import { getSettings } from '../site/settings'
import { artistEmail, sendMail } from './mail'

/** Only real Discord webhook addresses are ever called, so the setting cannot be pointed at anything else. */
export const DISCORD_WEBHOOK =
  /^https:\/\/(?:(?:canary|ptb)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,30}\/[\w-]{20,200}$/

/** Text written by clients is shown as typed: no formatting, no hidden links. */
const plain = (text: string) => text.replace(/([\\*_~`|>[\]()#-])/g, '\\$1')

/** Posts one message to the webhook. Throws with a readable reason when Discord refuses it. */
export async function postToDiscord(url: string, title: string, text: string, link?: string): Promise<void> {
  const settings = getSettings()
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10_000),
    body: JSON.stringify({
      username: `${settings.artistName} · Commissions`.slice(0, 80),
      // Nobody is pinged, whatever a client typed into their message.
      allowed_mentions: { parse: [] },
      embeds: [
        {
          title: plain(title).slice(0, 250),
          description: plain(text).slice(0, 3500),
          url: link,
          color: parseInt(settings.accent.slice(1), 16),
          timestamp: new Date().toISOString(),
        },
      ],
    }),
  })

  if (!res.ok)
    throw new Error(
      res.status === 404 || res.status === 401
        ? 'Discord does not know this webhook. It may have been deleted.'
        : `Discord answered with error ${res.status}.`,
    )
}

/**
 * Tells the artist about something, in the background: a problem with email or Discord is logged
 * and never breaks the request that caused it.
 */
export function tellArtist(title: string, text: string, link: string) {
  if (artistEmail()) sendMail(artistEmail(), { subject: title, text: `${text}\n\nOpen it: ${link}` })
  const discord = discordConfig()
  if (discord)
    postToDiscord(discord.url, title, text, link).catch((err: Error) =>
      console.error(`[discord] could not post "${title}": ${err.message}`),
    )
}
