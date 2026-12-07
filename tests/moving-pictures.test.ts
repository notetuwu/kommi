import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { ok, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()
await artist.login()
const { admin } = artist.api

const frame = (background: string) =>
  sharp({ create: { width: 80, height: 60, channels: 3, background } })
    .png()
    .toBuffer()
const gif = await sharp([await frame('#c33'), await frame('#33c'), await frame('#3c3')], { join: { animated: true } })
  .gif()
  .toBuffer()
const moving = () => new File([new Uint8Array(gif)], 'moving.gif', { type: 'image/gif' })

/** What a stored picture is made of, as the browser gets it. */
const stored = async (path: string) => {
  const answer = await artist.fetch(path)
  return sharp(Buffer.from(await answer.arrayBuffer()), { animated: true }).metadata()
}

describe('a moving GIF', () => {
  it('keeps moving in the showcase, large and small, at the size of one frame', async () => {
    const { works } = await ok(admin.works.$post({ form: { title: 'Loop', images: [moving()] } }))
    const [work] = works

    expect([work.width, work.height]).toEqual([80, 60])
    expect((await stored(`/public/works/${work.id}/image`)).pages).toBe(3)
    expect((await stored(`/public/works/${work.id}/image?size=thumb`)).pages).toBe(3)
  })

  it('keeps moving as an example of a commission type', async () => {
    await ok(admin.types.$post({ json: { name: 'Animated icon', description: '', price: 4000, slots: null } }))
    const type = (await ok(admin.types.$get())).find((one) => one.name === 'Animated icon')
    await ok(admin.works.$post({ form: { images: [moving()], exampleOf: String(type?.id) } }))

    const [example] = (await ok(admin.types.$get())).find((one) => one.id === type?.id)?.examples ?? []
    expect((await stored(`/public/works/${example.id}/image`)).pages).toBe(3)
    // An example belongs to its type, not to the portfolio.
    expect((await ok(admin.showcase.$get())).works.map((work) => work.title)).toEqual(['Loop'])
  })

  it('keeps moving in an update, with the watermark on it', async () => {
    const created = await ok(admin.commissions.$post({ json: { clientName: 'Mo', status: 'sketch' } }))
    const detail = await ok(
      admin.commissions[':id'].updates.$post({
        param: { id: String(created.id) },
        form: { message: 'A first loop.', watermark: '1', images: [moving()] },
      }),
    )
    const picture = detail.updates.at(-1)?.images[0]

    expect((await stored(`/admin/update-images/${picture?.id}`)).pages).toBe(3)
  })

  it('keeps moving as the background picture', async () => {
    const { look } = await ok(admin.background.$post({ query: { mode: 'light' }, form: { images: [moving()] } }))
    expect((await stored(`/public/background/${look.backgroundImage}`)).pages).toBe(3)
  })
})
