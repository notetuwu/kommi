// Turns what the artist wrote in the email editor into a safe email: HTML, with a plain text copy for
// mail programs that do not show it.
import { convert } from 'html-to-text'
import sanitize from 'sanitize-html'
import { EMAIL_IMAGE, EMAIL_WIDTH, escapeHtml, LINK_PLACEHOLDER } from '../../shared/email-html'
import { type EmailText, fillEmail } from '../../shared/emails'
import { getAccent } from '../site/settings'

const COLOUR = [/^#[0-9a-f]{3,8}$/i, /^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/]

/** Keeps the formatting the editor offers and drops everything else: scripts, forms, styles, pictures from elsewhere. */
export const cleanHtml = (html: string): string =>
  sanitize(html, {
    allowedTags: [
      ...['p', 'br', 'h1', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote', 'hr'],
      ...['strong', 'em', 'u', 's', 'code', 'pre', 'a', 'img', 'span'],
    ],
    allowedAttributes: { '*': ['style'], a: ['href'], img: ['src', 'alt', 'width'], ol: ['start'] },
    allowedStyles: {
      '*': { 'text-align': [/^(?:left|center|right)$/] },
      span: { color: COLOUR },
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    allowProtocolRelative: false,
    transformTags: { b: 'strong', i: 'em', strike: 's', del: 's' },
    exclusiveFilter: (frame) => frame.tag === 'img' && !EMAIL_IMAGE.test(frame.attribs.src ?? ''),
  })
    // Written the way the editor writes it, so an unchanged text stays the same.
    .replaceAll(' />', '>')
    .replace(/ href="([^"]*)"/g, (whole, href: string) =>
      // Only full addresses and the two placeholders: a link inside the site would lead nowhere from an inbox.
      /^(?:https?:\/\/|mailto:)/i.test(href) || LINK_PLACEHOLDER.test(href) ? whole : '',
    )

/** Fills {placeholders} in. Everything filled in is text, never HTML; an address becomes a link if it is not in one already. */
export function fillHtml(html: string, values: Record<string, string>): string {
  let insideLink = 0
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith('<')) {
        if (/^<a[\s>]/.test(part)) insideLink++
        if (part === '</a>') insideLink--

        return fillEmail(part, escaped(values))
      }

      return part.replace(/\{(\w+)\}/g, (whole, name: string) => {
        if (!Object.hasOwn(values, name)) return whole
        const value = escapeHtml(values[name])
        if (!insideLink && (name === 'link' || name === 'unsubscribe')) return `<a href="${value}">${value}</a>`

        return value.replace(/\r?\n/g, '<br>')
      })
    })
    .join('')
}

const escaped = (values: Record<string, string>) =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => [name, escapeHtml(value)]))

/** The plain frame around every email. Styles mail programs ignore are a bonus, never needed to read it. */
const page = (content: string, accent: string) => `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
p{margin:0 0 16px}h1,h2,h3{margin:24px 0 10px;line-height:1.25}h1{font-size:26px}h2{font-size:21px}h3{font-size:18px}
ul,ol{margin:0 0 16px;padding-left:24px}li p{margin:0}blockquote{margin:0 0 16px;padding-left:14px;border-left:3px solid #ddd}
hr{margin:24px 0;border:0;border-top:1px solid #ddd}img{max-width:100%;height:auto}a{color:${accent}}
</style></head>
<body style="margin:0;padding:0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:${EMAIL_WIDTH}px"><tr>
<td style="font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.55;text-align:left">${content}</td>
</tr></table></td></tr></table></body></html>`

const toText = (html: string) =>
  convert(html, {
    wordwrap: false,
    selectors: [
      { selector: 'a', options: { hideLinkHrefIfSameAsText: true, linkBrackets: ['(', ')'] } },
      { selector: 'img', format: 'skip' },
      ...['h1', 'h2', 'h3'].map((selector) => ({ selector, options: { uppercase: false } })),
    ],
  })

export interface RenderedEmail {
  subject: string
  text: string
  html: string
}

/** One email, ready to send. `values.link` also tells which address the site has, for the pictures. */
export function renderEmail({ subject, body }: EmailText, values: Record<string, string>): RenderedEmail {
  let content = fillHtml(cleanHtml(body), values)
  // The way out is in every waitlist email, even if the artist's own text left it out.
  if (values.unsubscribe && !content.includes(escapeHtml(values.unsubscribe))) {
    const leave = escapeHtml(values.unsubscribe)
    content += `<p>To leave the waitlist: <a href="${leave}">${leave}</a></p>`
  }

  const site = new URL(values.link).origin
  const html = content.replaceAll('src="/api/public/email-images/', `src="${site}/api/public/email-images/`)

  return { subject: fillEmail(subject, values), text: toText(html), html: page(html, getAccent()) }
}
