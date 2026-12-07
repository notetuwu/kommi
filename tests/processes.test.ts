import { describe, expect, it } from 'vitest'
import { EMAIL_TEMPLATES, type EmailTemplate } from '../shared/emails'
import { cleanProcesses, DEFAULT_STEPS, MAX_PROCESSES, pipelineOf, processOf } from '../shared/types'
import { ok, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const settings = async () => (await ok(artist.api.public.site.$get())).settings

const drawing = { ...DEFAULT_STEPS, sketch: { name: 'Sketch', about: '', on: true, icon: '' as const } }
const model = {
  ...DEFAULT_STEPS,
  sketch: { name: 'Blockout', about: '', on: true, icon: 'box' as const },
  refining: { name: 'Retopology', about: '', on: true, icon: '' as const },
}

describe('sets of stages', () => {
  it('turn the stages saved before there were sets into the first one', () => {
    const [first, ...rest] = cleanProcesses(undefined, { sketch: { name: 'Lines', on: true } })
    expect(rest).toEqual([])
    expect([first.id, first.steps.sketch.name, first.steps.refining.on]).toEqual(['main', 'Lines', false])
  })

  it('give each type to one set only, and none to the first', () => {
    const processes = cleanProcesses([
      { id: 'main', name: 'Drawing', types: [1, 2], steps: drawing },
      { id: 'model', name: '3D', types: [3, 4, 4], steps: model },
      { id: 'model', name: 'Again', types: [3, 5, -1, 'x'], steps: model },
    ])

    expect(processes.map((p) => [p.id, p.types])).toEqual([
      ['main', []],
      ['model', [3, 4]],
      ['model-2', [5]],
    ])

    expect(processOf(processes, 3).id).toBe('model')
    expect(processOf(processes, 9).id).toBe('main')
    expect(processOf(processes, null).id).toBe('main')
    expect(cleanProcesses(Array.from({ length: 10 }, () => ({}))).length).toBe(MAX_PROCESSES)
    expect(cleanProcesses([]).length).toBe(1)
  })

  it('use the spare stages only where they are switched on', () => {
    expect(pipelineOf(DEFAULT_STEPS)).not.toContain('refining')

    expect(pipelineOf(model)).toEqual([
      'requested',
      'queued',
      'sketch',
      'in_progress',
      'refining',
      'finishing',
      'completed',
    ])

    // A commission in a stage that was switched off keeps it.
    expect(pipelineOf(DEFAULT_STEPS, 'detailing')).toContain('detailing')
  })

  it('are followed by the commissions of their types, also on the tracking page', async () => {
    await ok(admin.types.$post({ json: { name: 'Avatar', description: '', price: 9000 } }))
    const avatar = (await ok(admin.types.$get())).find((t) => t.name === 'Avatar')?.id ?? 0
    const saved = await ok(
      admin.settings.$put({
        json: {
          ...(await settings()),
          processes: [
            { id: 'main', name: 'Drawing', types: [], steps: drawing },
            { id: 'model', name: '3D model', types: [avatar], steps: model },
          ],
        },
      }),
    )

    expect(saved.processes.map((p) => p.name)).toEqual(['Drawing', '3D model'])

    const json = { clientName: 'Kim', status: 'refining', typeName: 'Avatar' } as const
    const made = await ok(admin.commissions.$post({ json }))
    const other = await ok(admin.commissions.$post({ json: { clientName: 'Lee', status: 'sketch', typeName: 'Mug' } }))
    const { commissions } = await ok(admin.commissions.$get())
    const process = (id: number) => commissions.find((c) => c.id === id)?.process

    expect([process(made.id), process(other.id)]).toEqual(['model', 'main'])

    const code = commissions.find((c) => c.id === made.id)?.code ?? ''
    const track = await ok(artist.api.public.track[':code'].$get({ param: { code } }))

    expect([track.process, track.status]).toEqual(['model', 'refining'])
    const { queue } = await ok(artist.api.public.site.$get())

    expect(queue.map((item) => item.process).sort()).toEqual(['main', 'model'])
  })

  it('keep their stages when the settings are saved without them', async () => {
    const { processes: _processes, ...rest } = await settings()
    expect((await ok(admin.settings.$put({ json: rest }))).processes.length).toBe(2)
  })
})

describe('emails about a stage', () => {
  it('name the stage as the commission’s set of stages calls it', () => {
    const sketch = EMAIL_TEMPLATES.find((t) => t.key === 'status_sketch') as EmailTemplate | undefined
    expect([sketch?.subject, sketch?.extra]).toEqual(['Your commission: {stage} - {artist}', ['stage']])
    expect(EMAIL_TEMPLATES.some((t) => t.key === 'status_refining')).toBe(true)
  })
})
