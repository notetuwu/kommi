import { serve } from '@hono/node-server'
import { app } from './app'
import { BASE_URL, HOST, PORT } from './config'
import { db, startBackups } from './db'
import { printOwnerRecoveryLink } from './recovery'
import { setupCode } from './secrets'
import { startSpamCleanup } from './spam'
import { needsSetup } from './users'
import { startWaitlistTimer } from './waitlist'

startBackups()
startSpamCleanup()
startWaitlistTimer()

// For a forgotten owner password on a host without a command line: start once with RESET_OWNER=1.
if (process.env.RESET_OWNER === '1') printOwnerRecoveryLink()

const server = serve({ fetch: app.fetch, port: PORT, hostname: HOST }, (info) => {
  console.log(`[server] listening on http://${info.address}:${info.port}`)
  if (needsSetup()) {
    console.log(
      `\n[setup] This site has no owner yet. Finish the setup here:\n\n  ${BASE_URL || '<the address of your site>'}/setup/${setupCode()}\n`,
    )
  }
})

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    server.close()
    db.close()
    process.exit(0)
  })
}
