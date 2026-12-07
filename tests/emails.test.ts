import { describe, expect, it } from 'vitest'
import { asHtml } from '../shared/email-html'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const { cleanHtml, renderEmail } = await import('../server/mail/email-html')

const values = {
  name: 'Al<b>ex',
  title: 'My "cat" & dog',
  link: 'https://art.example/track/abc',
  artist: 'Mia',
  message: 'One\r\nTwo <script>x</script>',
}

describe('cleaning what was written', () => {
  it('keeps formatting', () => {
    const html =
      '<h2>Hi</h2><p style="text-align:center"><strong>a</strong> <em>b</em> <u>c</u> <s>d</s> <span style="color:#ff0000">e</span></p><ul><li><p>f</p></li></ul>'
    expect(cleanHtml(html)).toBe(html)
  })

  it('drops everything dangerous', () => {
    const dirty =
      '<p onclick="x()">a<script>alert(1)</script><a href="javascript:x()">b</a><a href="/admin">c</a><iframe src="//e"></iframe><img src="https://evil.example/t.gif"><span style="color:red;background:url(x)">d</span></p>'
    expect(cleanHtml(dirty)).toBe('<p>a<a>b</a><a>c</a><span>d</span></p>')
  })

  it('keeps links to addresses and placeholders', () => {
    const html = '<p><a href="{link}">a</a><a href="https://x.example">b</a><a href="mailto:a@b.co">c</a></p>'
    expect(cleanHtml(html)).toBe(html)
  })
})

describe('the finished email', () => {
  const render = (body: string, more = {}) => renderEmail({ subject: 'For {name}', body }, { ...values, ...more })

  it('shows what clients typed as text, never as HTML', () => {
    const { html } = render('<p>{name} {title}<br>{message}</p>')
    expect(html).toContain('Al&lt;b&gt;ex My &quot;cat&quot; &amp; dog<br>One<br>Two &lt;script&gt;')
    expect(html).not.toContain('<script>')
  })

  it('makes addresses clickable, but not twice', () => {
    const link = '<a href="https://art.example/track/abc">'
    expect(render('<p>{link}</p>').html).toContain(`${link}https://art.example/track/abc</a>`)
    expect(render('<p><a href="{link}">Open</a></p>').html).toContain(`${link}Open</a>`)
    expect(render('<p><a href="{link}">{link}</a></p>').html.match(/<a /g)).toHaveLength(1)
  })

  it('has a plain text copy', () => {
    const { text, subject } = render(asHtml('Hi {name},\n\nsee {link}\n\n{artist}'))
    expect(text).toBe('Hi Al<b>ex,\n\nsee https://art.example/track/abc\n\nMia')
    expect(subject).toBe('For Al<b>ex')
  })

  it('always has the way off the waitlist', () => {
    const unsubscribe = 'https://art.example/waitlist/leave/t'
    expect(render('<p>Open!</p>', { unsubscribe }).text).toContain(unsubscribe)
    expect(render('<p>{unsubscribe}</p>', { unsubscribe }).text.split(unsubscribe)).toHaveLength(2)
  })
})

describe('saving', () => {
  it('cleans and keeps own texts, and forgets the standard one', async () => {
    const saved = await ok(
      admin.emails.$put({ json: { update: { subject: 'News', body: '<p><b>Hi</b><script>x</script></p>' } } }),
    )

    expect(saved.update).toEqual({ subject: 'News', body: '<p><strong>Hi</strong></p>' })
    const { EMAIL_TEMPLATES } = await import('../shared/emails')
    const all = Object.fromEntries(EMAIL_TEMPLATES.map((t) => [t.key, { subject: t.subject, body: asHtml(t.body) }]))

    expect(await ok(admin.emails.$put({ json: all }))).toEqual({})
  })

  it('takes many long texts at once, and refuses one that is too long', async () => {
    const { EMAIL_TEMPLATES } = await import('../shared/emails')
    const long = `<p>${'a'.repeat(18_000)}</p>`
    const all = Object.fromEntries(EMAIL_TEMPLATES.map((t) => [t.key, { subject: 'S', body: long }]))

    expect(Object.keys(await ok(admin.emails.$put({ json: all })))).toHaveLength(EMAIL_TEMPLATES.length)
    await refused(admin.emails.$put({ json: { update: { subject: 'S', body: 'a'.repeat(20_001) } } }), 400)
  })

  it('turns texts from before the editor into HTML', async () => {
    const { db } = await import('../server/core/db')
    db.prepare("UPDATE settings SET value = ? WHERE key = 'emails'").run(
      JSON.stringify({ update: { subject: 'Old', body: 'Hi {name} & co,\n\nline\n{link}' } }),
    )
    expect((await ok(admin.emails.$get())).update?.body).toBe('<p>Hi {name} &amp; co,</p><p>line<br>{link}</p>')
  })
})

describe('pictures', () => {
  it('are stored by the artist and shown to everyone', async () => {
    const { src, width } = await ok(admin['email-images'].$post({ form: { images: [image()] } }))

    expect(src).toMatch(/^\/api\/public\/email-images\/[a-f0-9]{32}\.jpg$/)
    expect(width).toBe(40)
    const res = await site.browser().fetch(src.replace('/api', ''))

    expect([res.status, res.headers.get('cross-origin-resource-policy')]).toEqual([200, 'cross-origin'])
    expect(renderEmail({ subject: '', body: `<p><img src="${src}" width="40"></p>` }, values).html).toContain(
      `src="https://art.example${src}"`,
    )
    await refused(site.browser().api.admin['email-images'].$post({ form: { images: [image()] } }), 401)
    await refused(site.browser().fetch('/public/email-images/..%2f..%2fcommissions.db'), 404)
  })
})
