import { describe, expect, it } from 'vitest'
import { image, ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()

await artist.login()
const { admin } = artist.api
const client = site.browser()
const settings = async () => (await ok(artist.api.public.site.$get())).settings
const request = (answers: Record<string, string>) =>
  client.api.public.requests.$post({
    form: {
      name: 'Alex Example',
      contact: 'alex@example.com',
      description: 'A portrait of my cat, please.',
      answers: JSON.stringify(answers),
    },
  })

describe('your own questions', () => {
  it('keeps only usable questions', async () => {
    const questions = [
      { id: 'size', label: 'Which size?', kind: 'choice', options: ['Bust', 'Full body', 'Bust'], required: true },
      { id: 'adult', label: 'I am over 18', kind: 'check', required: false },
      { id: 'when', label: '  When do you need it?  ', kind: 'long' },
      { id: 'empty', label: 'A choice without options', kind: 'choice', options: [] },
      { id: 'nolabel', label: '' },
    ]

    const saved = await ok(admin.settings.$put({ json: { ...(await settings()), questions } }))
    expect(saved.questions.map((q) => [q.id, q.label, q.options])).toEqual([
      ['size', 'Which size?', ['Bust', 'Full body']],
      ['adult', 'I am over 18', []],
      ['when', 'When do you need it?', []],
    ])
  })

  it('can have a picture', async () => {
    const { key } = await ok(admin['question-image'].$post({ form: { images: [image()] } }))
    const picture = await client.fetch(`/public/question-image/${key}`)

    expect(picture.headers.get('content-type')).toBe('image/webp')
  })

  it('refuses a request without a required answer, or with one that was not offered', async () => {
    await refused(request({}), 400)
    await refused(request({ size: 'Half body' }), 400)
  })

  it('keeps the answers with the questions as they were worded', async () => {
    const answer = await ok(request({ size: 'Full body', adult: 'yes', when: 'By March\nif possible' }))

    expect('code' in answer).toBe(true)
    const { commissions } = await ok(admin.commissions.$get())
    const id = String(commissions[0].id)
    const before = await ok(admin.commissions[':id'].$get({ param: { id } }))
    expect(before.answers).toEqual([
      { question: 'Which size?', answer: 'Full body' },
      { question: 'I am over 18', answer: 'Yes' },
      { question: 'When do you need it?', answer: 'By March\nif possible' },
    ])

    const current = await settings()
    const reworded = current.questions.map((q) => (q.id === 'size' ? { ...q, label: 'Size' } : q))

    await ok(admin.settings.$put({ json: { ...current, questions: reworded } }))
    expect((await ok(admin.commissions[':id'].$get({ param: { id } }))).answers).toEqual(before.answers)
  })
})

describe('questions for some types only', () => {
  it('are asked, and kept, only for those types', async () => {
    const [first, second] = await ok(admin.types.$get())
    const questions = [
      { id: 'emotes', label: 'How many emotes?', kind: 'text', required: true, types: [first.id] },
      { id: 'anyone', label: 'Anything else?', kind: 'text', required: false },
    ]

    await ok(admin.settings.$put({ json: { ...(await settings()), questions } }))

    const send = (typeId: number, answers: Record<string, string>) =>
      client.api.public.requests.$post({
        form: {
          name: 'Alex Example',
          contact: 'alex@example.com',
          description: 'A portrait of my cat, please.',
          typeId: String(typeId),
          answers: JSON.stringify(answers),
        },
      })

    await refused(send(first.id, {}), 400)
    await ok(send(second.id, { emotes: 'three', anyone: 'No' }))
    const { commissions } = await ok(admin.commissions.$get())
    const latest = await ok(admin.commissions[':id'].$get({ param: { id: String(commissions[0].id) } }))

    expect(latest.answers).toEqual([{ question: 'Anything else?', answer: 'No' }])
  })
})

describe('stages', () => {
  it('can be renamed and switched off, but In progress stays', async () => {
    const steps = {
      sketch: { name: '  Lineart ', about: 'Clean lines first.', on: false, icon: 'pen' },
      in_progress: { name: 'Colour', about: '', on: false, icon: 'not-an-icon' },
      finishing: { name: '', about: '', on: true, icon: '' },
    }

    const processes = [{ id: 'main', name: '', types: [], steps }]
    const saved = await ok(admin.settings.$put({ json: { ...(await settings()), processes } }))
    expect(saved.processes[0].steps).toEqual({
      sketch: { name: 'Lineart', about: 'Clean lines first.', on: false, icon: 'pen' },
      in_progress: { name: 'Colour', about: '', on: true, icon: '' },
      refining: { name: '', about: '', on: false, icon: '' },
      detailing: { name: '', about: '', on: false, icon: '' },
      finishing: { name: '', about: '', on: true, icon: '' },
    })

    // Leaving the stages out keeps them as they are.
    const { processes: _processes, ...rest } = await settings()

    expect((await ok(admin.settings.$put({ json: rest }))).processes).toEqual(saved.processes)
  })
})
