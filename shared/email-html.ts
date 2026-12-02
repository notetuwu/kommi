/** Where a picture in an email is kept. The address is the same in the editor and, with the site's domain in front, in the email. */
export const EMAIL_IMAGE = /^\/api\/public\/email-images\/[a-f0-9]{32}\.(?:png|jpg)$/

/** A link in an email may lead to one of these instead of a fixed address. */
export const LINK_PLACEHOLDER = /^\{(?:link|unsubscribe)\}$/

/** A few wider than this would push the text off the side in most mail programs. */
export const EMAIL_WIDTH = 560

export const escapeHtml = (text: string) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

/** Plain text as HTML: an empty line starts a new paragraph. Written the way the editor writes it. */
export const textToHtml = (text: string): string =>
  text
    .trim()
    .split(/\n{2,}/)
    .map((part) => {
      const safe = part.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
      return `<p>${safe.replaceAll('\n', '<br>')}</p>`
    })
    .join('')

/** Email texts saved before there was an editor are plain text; this turns them into HTML once. */
export const asHtml = (body: string): string =>
  /<\/(?:p|h[1-3]|ul|ol|blockquote)>/.test(body) ? body : textToHtml(body)
