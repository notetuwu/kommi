// English: the language every other one is checked against. A new language is a copy of this folder,
// translated, and one more line in src/i18n.ts.
import { common } from './common'
import { home } from './home'
import { request } from './request'
import { track } from './track'

export const en = { common, home, request, track }
export type Locale = typeof en
