import { describe, expect, it } from 'vitest'
import { ok, refused, startSite } from './helpers'

const site = await startSite()
const artist = site.browser()
await artist.login()
const { admin } = artist.api

const settings = async () => (await ok(artist.api.public.site.$get())).settings
const save = async (change: object) => ok(admin.settings.$put({ json: { ...(await settings()), ...change } }))

await ok(admin.types.$post({ json: { name: 'Portrait', description: '', price: 5000, slots: null } }))
const portrait = (await ok(admin.types.$get())).find((type) => type.name === 'Portrait')?.id ?? 0
const form = (name: string, more: object = {}) => ({
  name,
  contact: `${name}@example.com`,
  description: `A portrait of ${name}'s dog, please, in warm colours.`,
  typeId: String(portrait),
  ...more,
})
const requestOf = async (name: string) => {
  const { commissions } = await ok(admin.commissions.$get())
  const found = commissions.find((c) => c.clientName === name)
  return ok(admin.commissions[':id'].$get({ param: { id: String(found?.id) } }))
}

describe('answers that cost extra', () => {
  it('are added to the price and listed with the extras', async () => {
    const question = {
      id: 'ears1',
      label: 'Ears',
      hint: '',
      kind: 'choice',
      options: ['None', 'Animal ears'],
      prices: [0, 1000],
      image: '',
      required: true,
      types: [],
    }
    const rush = {
      ...question,
      id: 'rush1',
      label: 'Rush order',
      kind: 'check',
      options: [],
      prices: [1500],
      required: false,
    }
    const saved = await save({ confirmRequests: false, questions: [question, rush] })
    expect(saved.questions.map((q) => q.prices)).toEqual([[0, 1000], [1500]])

    const answers = JSON.stringify({ ears1: 'Animal ears' })
    await ok(site.browser('10.3.0.1').api.public.requests.$post({ form: form('ada', { answers }) }))
    const withEars = await requestOf('ada')
    expect(withEars.price).toBe(6000)
    expect(withEars.addons).toEqual([{ name: 'Ears: Animal ears', qty: 1, amount: 1000 }])

    const plain = JSON.stringify({ ears1: 'None', rush1: 'yes' })
    await ok(site.browser('10.3.0.2').api.public.requests.$post({ form: form('bea', { answers: plain }) }))
    const rushed = await requestOf('bea')
    expect(rushed.price).toBe(6500)
    expect(rushed.addons).toEqual([{ name: 'Rush order', qty: 1, amount: 1500 }])
  })
})

describe('what a client confirms before requesting', () => {
  it('has to be ticked, and is kept with the request', async () => {
    await save({ questions: [], terms: '', confirmations: 'I know a request may be declined.\n\nI will pay on time.' })

    await refused(site.browser('10.3.0.3').api.public.requests.$post({ form: form('cy') }), 400)
    await ok(site.browser('10.3.0.4').api.public.requests.$post({ form: form('dee', { terms: '1' }) }))

    expect((await requestOf('dee')).termsText).toBe(
      'Confirmed:\n- I know a request may be declined.\n- I will pay on time.',
    )
  })
})

describe('usage rights a client chooses', () => {
  it('have to be chosen, cost what the artist set, and end up on the commission', async () => {
    await save({ confirmations: '' })
    const rights = { body: 'You may sell things with it on them.' }
    await ok(admin.licences.$post({ json: { name: 'Personal', body: 'For yourself.', offered: true } }))
    await ok(admin.licences.$post({ json: { name: 'Commercial', ...rights, percent: 50, offered: true } }))
    await ok(admin.licences.$post({ json: { name: 'Only from me', body: 'Given out by hand.', price: 9900 } }))

    const offered = (await ok(artist.api.public.site.$get())).licences
    expect(offered.map((licence) => licence.name)).toEqual(['Personal', 'Commercial'])
    const [personal, commercial] = offered

    await refused(site.browser('10.3.0.5').api.public.requests.$post({ form: form('eli') }), 400)

    const pick = (id: number) => ({ licence: String(id) })
    await ok(site.browser('10.3.0.6').api.public.requests.$post({ form: form('fay', pick(personal.id)) }))
    await ok(site.browser('10.3.0.7').api.public.requests.$post({ form: form('gus', pick(commercial.id)) }))

    const free = await requestOf('fay')
    expect([free.price, free.licence?.name]).toEqual([5000, 'Personal'])

    // Half of the type's starting price of 50 on top.
    const paid = await requestOf('gus')
    expect([paid.price, paid.licence?.name]).toEqual([7500, 'Commercial'])
    expect(paid.addons).toEqual([{ name: 'Usage rights: Commercial', qty: 1, amount: 2500 }])
  })
})

describe('an extra that asks for details, and the ways to reach a client', () => {
  it('keeps what the client wrote with the extra, and their other contact with the answers', async () => {
    for (const licence of await ok(admin.licences.$get()))
      await ok(admin.licences[':id'].$delete({ param: { id: String(licence.id) } }))
    await ok(
      admin.addons.$post({ json: { name: 'Extra character', price: 2000, multiple: true, prompt: 'Who are they?' } }),
    )
    const extra = (await ok(admin.addons.$get())).find((addon) => addon.name === 'Extra character')

    const more = {
      addons: JSON.stringify({ [String(extra?.id)]: 2 }),
      addonNotes: JSON.stringify({ [String(extra?.id)]: 'My two cats, Miso and Nori.' }),
      handles: 'Discord: hal',
      tip: '500',
    }
    await ok(site.browser('10.3.0.8').api.public.requests.$post({ form: form('hal', more) }))

    const request = await requestOf('hal')
    expect(request.addons).toEqual([
      { name: 'Extra character', qty: 2, amount: 4000, note: 'My two cats, Miso and Nori.' },
      { name: 'Tip', qty: 1, amount: 500 },
    ])
    expect(request.price).toBe(9500)
    expect(request.answers).toEqual([{ question: 'Also reachable at', answer: 'Discord: hal' }])

    // Without an email address there is nowhere to reply to.
    await refused(site.browser('10.3.0.9').api.public.requests.$post({ form: form('ivy', { contact: '@ivy' }) }), 400)
  })
})
