import { Hono } from 'hono'
import { languageSchema } from '../../shared/schemas/settings'
import { BUILT_IN_LANGUAGES, isLanguageCode, MAX_LANGUAGES } from '../../shared/types'
import { fail } from '../core/errors'
import type { AdminEnv } from '../core/http'
import { validate } from '../core/validate'
import { languageSummaries, languageTexts, removeLanguage, saveLanguage } from './languages'

/** Public: the texts of an added language, fetched only by visitors who pick it. */
export const languagePublicApi = new Hono().get('/public/languages/:code', (c) => {
  const texts = languageTexts(c.req.param('code'))
  if (!texts) return fail(404, 'Not found.')

  return c.json(texts)
})

/** Adding, replacing and removing languages. */
export const languageApi = new Hono<AdminEnv>()
  .get('/admin/languages', (c) => c.json(languageSummaries()))

  .put('/admin/languages/:code', validate('json', languageSchema), (c) => {
    const code = c.req.param('code').toLowerCase()
    if (!isLanguageCode(code)) return fail(400, 'Use a language code such as "fr" or "pt-br".')
    if (BUILT_IN_LANGUAGES.includes(code)) return fail(400, 'That language comes with the site already.')
    const known = languageSummaries().some((l) => l.code === code)
    if (!known && languageSummaries().length >= MAX_LANGUAGES)
      return fail(400, `There can be up to ${MAX_LANGUAGES} added languages.`)

    const { name, texts } = c.req.valid('json')

    return c.json(saveLanguage(code, name, texts))
  })

  .delete('/admin/languages/:code', (c) => c.json(removeLanguage(c.req.param('code'))))
