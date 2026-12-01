// Starts the API and the Vite dev server on the first free ports, so a busy 5173 or 8787 is never a problem.
import { spawn } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'

/** True if something already answers on this port. */
function answers(port, host) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host })
    const done = (result) => {
      socket.destroy()
      resolve(result)
    }
    socket.setTimeout(400, () => done(false))
    socket.once('connect', () => done(true))
    socket.once('error', () => done(false))
  })
}

function canListen(port, host) {
  return new Promise((resolve) => {
    const probe = net.createServer()
    // A machine without IPv6 (or IPv4) is not a reason to call the port busy.
    probe.once('error', (err) => resolve(err.code === 'EAFNOSUPPORT' || err.code === 'EADDRNOTAVAIL'))
    probe.listen(port, host, () => probe.close(() => resolve(true)))
  })
}

/**
 * A port counts as free only if nothing holds it on IPv4 or IPv6. Checking both matters: another
 * app on 127.0.0.1 and Vite on ::1 can otherwise share a port number without either noticing.
 */
async function isFree(port) {
  for (const host of ['127.0.0.1', '::1']) {
    if (await answers(port, host)) return false
    if (!(await canListen(port, host))) return false
  }
  return true
}

async function freePort(start) {
  for (let port = start; port < start + 200; port++) {
    if (await isFree(port)) return port
  }
  throw new Error(`No free port found from ${start}`)
}

const apiPort = await freePort(Number(process.env.PORT ?? 8787))
const webPort = await freePort(Number(process.env.WEB_PORT ?? 5173))

console.log(`\n  App:  http://localhost:${webPort}\n  API:  http://127.0.0.1:${apiPort}\n`)

const child = spawn(
  `concurrently -k -n api,web -c magenta,cyan "node --watch --import tsx server/index.ts" "vite --port ${webPort} --strictPort"`,
  {
    stdio: 'inherit',
    shell: true,
    env: {
      ...process.env,
      // Lets this script work when started directly, not only through `npm run dev`.
      PATH: path.resolve('node_modules/.bin') + path.delimiter + process.env.PATH,
      PORT: String(apiPort),
      API_PORT: String(apiPort),
    },
  },
)
child.on('exit', (code) => process.exit(code ?? 0))
