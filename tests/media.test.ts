import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const { artist, client, code, id } = await site.withRequest()
// The start of an MP3 file, then some sound: enough for the site to tell what it is.
const sound = new Uint8Array([...new TextEncoder().encode('ID3'), 3, 0, 0, ...Array.from({ length: 200 }, (_, i) => i)])
const upload = (body: Uint8Array, query: string) =>
  artist.fetch(`/admin/commissions/${id}/media?${query}`, {
    method: 'POST',
    headers: { 'content-type': 'application/octet-stream' },
    body,
  })

describe('sound and video in updates', () => {
  it('refuses a file that is not sound or video', async () => {
    await refused(upload(new TextEncoder().encode('<html>not a song</html>'), 'name=page.mp3'), 400)
  })

  it('posts an update with the file, which the client can play and skip through', async () => {
    const res = await upload(sound, 'name=take%201.mp3&message=First%20take&approval=1')

    expect(res.status).toBe(201)
    const track = await ok(client.api.public.track[':code'].$get({ param: { code } }))
    const [update] = track.updates
    expect([update.message, update.approval, update.media.map((m) => [m.kind, m.name])]).toEqual([
      'First take',
      'pending',
      [['audio', 'take 1.mp3']],
    ])

    const address = `/public/track/${code}/media/${update.media[0].id}`
    const whole = await client.fetch(address)
    expect([whole.status, whole.headers.get('content-type'), (await whole.arrayBuffer()).byteLength]).toEqual([
      200,
      'audio/mpeg',
      sound.length,
    ])

    const part = await client.fetch(address, { headers: { range: 'bytes=10-19' } })

    expect([part.status, part.headers.get('content-range')]).toEqual([206, `bytes 10-19/${sound.length}`])
    expect([...new Uint8Array(await part.arrayBuffer())]).toEqual([...sound.slice(10, 20)])
    // Another commission's link opens nothing.
    await refused(client.fetch(`/public/track/aaaaaaaaaaaa/media/${update.media[0].id}`), 404)

    await ok(
      artist.api.admin.commissions[':id'].updates[':updateId'].$delete({ param: { id, updateId: String(update.id) } }),
    )
    await refused(client.fetch(address), 404)
  })
})

describe('sound and video in the portfolio', () => {
  it('shows a piece on the public site until it is removed', async () => {
    const res = await artist.fetch('/admin/showcase-media?title=Voice%20reel', {
      method: 'POST',
      headers: { 'content-type': 'application/octet-stream' },
      body: sound,
    })

    expect(res.status).toBe(201)
    const visitor = site.browser()
    const [piece] = (await ok(visitor.api.public.site.$get())).media

    expect([piece.title, piece.kind]).toEqual(['Voice reel', 'audio'])
    const played = await visitor.fetch(`/public/showcase-media/${piece.id}`, { headers: { range: 'bytes=0-2' } })

    expect([played.status, new TextDecoder().decode(await played.arrayBuffer())]).toEqual([206, 'ID3'])
    await ok(artist.api.admin['showcase-media'][':id'].$delete({ param: { id: String(piece.id) } }))
    expect((await ok(visitor.api.public.site.$get())).media).toEqual([])
  })
})
