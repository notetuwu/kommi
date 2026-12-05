import { describe, expect, it } from 'vitest'
import { OWNER, ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()
const { admin } = artist.api

describe('kinds of work', () => {
  it('set a new site up for the kind of work picked during setup', async () => {
    await ok(
      artist.api.public.setup.$post({
        json: { code: 'dev', ...OWNER, artistName: 'Sam', currency: 'EUR', accent: '#3f8f6b', kind: 'voice' },
      }),
    )
    const { settings, types } = await ok(artist.api.public.site.$get())
    expect(types.map((t) => t.name)).toEqual(['Short lines', 'Voice pack', 'Narration'])
    expect(settings.questions.map((q) => q.label)).toEqual(['Your script', 'How will you use it?'])
    expect([settings.steps.sketch.name, settings.steps.in_progress.name, settings.steps.finishing.name]).toEqual([
      'Script check',
      'Recording',
      'Editing',
    ])
    expect([settings.heroTitle, settings.tagline]).toEqual([
      'Voice work by {name}',
      'Voices for your characters, streams and stories.',
    ])
  })

  it('add their types next to the site own ones later, without doubles', async () => {
    await ok(admin.types.$post({ json: { name: 'Prop', description: 'My own', price: 100 } }))
    const next = await ok(admin['work-kind'].$post({ json: { kind: '3d' } }))
    expect(next.steps.sketch.name).toBe('Blockout')
    const names = (await ok(admin.types.$get())).map((t) => t.name)
    expect(names).toEqual(['Short lines', 'Voice pack', 'Narration', 'Prop', 'Character model', 'Rigging'])
    await refused(admin['work-kind'].$post({ json: { kind: 'nonsense' } }), 404)
  })
})
