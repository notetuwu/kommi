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
    const { steps } = settings.processes[0]
    expect([steps.sketch.name, steps.in_progress.name, steps.finishing.name]).toEqual([
      'Script check',
      'Recording',
      'Editing',
    ])

    expect([settings.heroTitle, settings.tagline]).toEqual([
      'Voice work by {name}',
      'Voices for your characters, streams and stories.',
    ])
  })

  it('switch to one later, adding their types next to the site own ones without doubles', async () => {
    await ok(admin.types.$post({ json: { name: 'Prop', description: 'My own', price: 100 } }))
    const next = await ok(admin['work-kind'].$post({ json: { kind: '3d', mode: 'replace' } }))

    expect(next.processes.map((p) => p.steps.sketch.name)).toEqual(['Blockout'])
    const names = (await ok(admin.types.$get())).map((t) => t.name)

    expect(names).toEqual(['Short lines', 'Voice pack', 'Narration', 'Prop', 'Character model', 'Rigging'])
    await refused(admin['work-kind'].$post({ json: { kind: 'nonsense', mode: 'replace' } }), 404)
  })

  it('add one next to what the site offers, with stages and questions of its own', async () => {
    const before = await ok(artist.api.public.site.$get())
    const next = await ok(admin['work-kind'].$post({ json: { kind: 'music', mode: 'add' } }))
    const types = await ok(admin.types.$get())
    const music = ['Loop or jingle', 'Song', 'Sound effects'].map((name) => types.find((t) => t.name === name)?.id)
    const own = next.processes.find((p) => p.id === 'music')

    expect(next.processes.length).toBe(2)
    expect(own?.steps.sketch.name).toBe('Demo')
    expect(own?.types.length).toBe(3)
    expect(own?.types.every((id) => music.includes(id))).toBe(true)
    // The site's own stages, questions and heading stay; the kind's questions are asked only for its types.
    expect(next.processes[0].steps.sketch.name).toBe('Blockout')
    expect(next.heroTitle).toBe(before.settings.heroTitle)
    const added = next.questions.filter((q) => !before.settings.questions.some((b) => b.id === q.id))

    expect(added.length).toBeGreaterThan(0)
    expect(added.every((q) => q.types.length && q.types.every((id) => own?.types.includes(id)))).toBe(true)
    // Adding it again changes nothing.
    const again = await ok(admin['work-kind'].$post({ json: { kind: 'music', mode: 'add' } }))

    expect([again.processes.length, again.questions.length]).toEqual([2, next.questions.length])
  })
})
