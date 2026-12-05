// Starts vitest from the project folder spelled with a capital drive letter. On Windows, a terminal may name
// the folder c:\... instead of C:\..., and vitest then loads itself twice under the two spellings: every test
// file fails at its first `describe` with "Cannot read properties of undefined (reading 'config')".
import { spawnSync } from 'node:child_process'
import path from 'node:path'

const cwd = process.cwd().replace(/^[a-z]:/, (drive) => drive.toUpperCase())
const vitest = path.join(cwd, 'node_modules', 'vitest', 'vitest.mjs')
const run = spawnSync(process.execPath, [vitest, ...process.argv.slice(2)], { cwd, stdio: 'inherit' })
process.exit(run.status ?? 1)
