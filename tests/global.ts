import fs from 'node:fs'

/** Runs once after all tests: removes the temporary database folder made in vitest.config.ts. */
export function teardown() {
  const dir = process.env.KOMMI_TEST_DIR
  if (!dir) return

  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 })
  } catch {
    // Windows may still hold the database file for a moment. The folder is in the system's temp directory and harmless.
  }
}
