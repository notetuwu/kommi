// Checks that every text the pages ask for exists in the English translation file.
// (Other languages are checked against English by the type checker.)
import fs from 'node:fs'
import path from 'node:path'
import { en } from '../src/locales/en'

const walk = (dir: string): string[] =>
  fs
    .readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]))

const has = (key: string): boolean => {
  let node: unknown = en
  const parts = key.split('.')
  for (const [i, part] of parts.entries()) {
    const branch = node as Record<string, unknown>
    // Counted texts are stored as key_one / key_other.
    node = branch?.[part] ?? (i === parts.length - 1 ? branch?.[`${part}_other`] : undefined)
  }

  return typeof node === 'string'
}

let used = 0
const missing: string[] = []
for (const file of walk('src').filter((f) => /\.tsx?$/.test(f) && !f.includes('locales'))) {
  for (const match of fs.readFileSync(file, 'utf8').matchAll(/\bt\(\s*'([\w.]+)'/g)) {
    used++
    if (!has(match[1])) missing.push(`${match[1]}  (${file})`)
  }
}

if (missing.length) {
  console.error(`Texts missing from src/locales/en:\n  ${missing.join('\n  ')}`)
  process.exit(1)
}

console.log(`Translations: all ${used} texts found.`)
