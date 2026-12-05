import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Every test file gets an empty site in a folder of its own (see tests/helpers.ts), all inside this one.
// tests/global.ts deletes it afterwards.
const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kommi-test-'))
process.env.KOMMI_TEST_DIR = testDir

// Run the tests with `npm test`: it starts vitest through scripts/vitest.mjs, which avoids a Windows problem
// with the spelling of the drive letter.
export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: './tests/global.ts',
    env: {
      NODE_ENV: 'development',
      KOMMI_TEST_DIR: testDir,
      // The app runs inside the test without a network connection; the caller's address comes from this header.
      TRUST_PROXY: '1',
      ADMIN_PASSWORD_HASH: '',
      SMTP_HOST: '',
    },
  },
})
