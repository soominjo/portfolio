// Drives a headless Chromium browser (Microsoft Edge unless BROWSER_PATH names
// another) over the DevTools protocol, rendering on the real GPU so WebGL works.
// No dependencies: Node 24's global WebSocket and fetch.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const KNOWN_BROWSERS = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/microsoft-edge',
  '/usr/bin/google-chrome',
]
const CALL_TIMEOUT_MS = 60_000
const START_TIMEOUT_MS = 10_000
const POLL_MS = 100

interface CdpMessage {
  readonly id?: number
  readonly method?: string
  readonly params?: Record<string, unknown>
  readonly result?: unknown
  readonly error?: { readonly message: string }
}

interface CdpSession {
  send<T>(method: string, params?: Record<string, unknown>): Promise<T>
  on(method: string, listener: (params: Record<string, unknown>) => void): void
  close(): void
}

export interface HeadlessPage {
  /** Uncaught exceptions and console errors the page reported so far. */
  readonly errors: readonly string[]
  goto(url: string): Promise<void>
  /** Evaluates `expression` in the page, awaiting a promise, and returns its value. */
  evaluate<T>(expression: string): Promise<T>
  /** Waits until `expression` is truthy in the page. */
  waitFor(expression: string, timeoutMs?: number): Promise<void>
}

export interface HeadlessBrowser {
  newPage(viewport: { readonly width: number; readonly height: number }): Promise<HeadlessPage>
  close(): Promise<void>
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

function findBrowser(): string {
  const chosen = process.env.BROWSER_PATH
  if (chosen) {
    if (!existsSync(chosen)) throw new Error(`BROWSER_PATH points at ${chosen}, which does not exist.`)
    return chosen
  }
  const found = KNOWN_BROWSERS.find((path) => existsSync(path))
  if (!found) throw new Error('No Edge or Chrome found. Set BROWSER_PATH to a Chromium browser.')
  return found
}

async function getJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init)
  if (!response.ok) throw new Error(`${url} answered ${response.status}`)
  return (await response.json()) as T
}

async function connect(wsUrl: string): Promise<CdpSession> {
  const socket = new WebSocket(wsUrl)
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  let nextId = 1
  const pending = new Map<number, { resolve: (value: unknown) => void; reject: (error: Error) => void; timer: NodeJS.Timeout }>()
  const listeners = new Map<string, ((params: Record<string, unknown>) => void)[]>()
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data)) as CdpMessage
    const call = message.id === undefined ? undefined : pending.get(message.id)
    if (call && message.id !== undefined) {
      pending.delete(message.id)
      clearTimeout(call.timer)
      if (message.error) call.reject(new Error(message.error.message))
      else call.resolve(message.result)
    } else if (message.method) {
      for (const listener of listeners.get(message.method) ?? []) listener(message.params ?? {})
    }
  })
  return {
    send<T>(method: string, params: Record<string, unknown> = {}) {
      const id = nextId++
      socket.send(JSON.stringify({ id, method, params }))
      return new Promise<T>((resolve, reject) => {
        const timer = setTimeout(() => {
          pending.delete(id)
          reject(new Error(`The browser did not answer ${method} in time.`))
        }, CALL_TIMEOUT_MS)
        pending.set(id, { resolve: resolve as (value: unknown) => void, reject, timer })
      })
    },
    on(method, listener) {
      listeners.set(method, [...(listeners.get(method) ?? []), listener])
    },
    close() {
      socket.close()
    },
  }
}

function describeException(params: Record<string, unknown>): string {
  const details = params.exceptionDetails as { text?: string; exception?: { description?: string } } | undefined
  return details?.exception?.description ?? details?.text ?? 'unknown exception'
}

async function openPage(base: string, viewport: { readonly width: number; readonly height: number }): Promise<HeadlessPage> {
  const target = await getJson<{ webSocketDebuggerUrl: string }>(`${base}/json/new?about:blank`, { method: 'PUT' })
  const session = await connect(target.webSocketDebuggerUrl)
  const errors: string[] = []
  session.on('Runtime.exceptionThrown', (params) => errors.push(describeException(params)))
  session.on('Runtime.consoleAPICalled', (params) => {
    if (params.type !== 'error') return
    const args = (params.args as { value?: unknown; description?: string }[] | undefined) ?? []
    errors.push(args.map((arg) => String(arg.value ?? arg.description)).join(' '))
  })
  await session.send('Page.enable')
  await session.send('Runtime.enable')
  await session.send('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 1, mobile: false })

  const evaluate = async <T>(expression: string): Promise<T> => {
    const { result, exceptionDetails } = await session.send<{ result: { value: T }; exceptionDetails?: unknown }>('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (exceptionDetails) throw new Error(describeException({ exceptionDetails }))
    return result.value
  }

  return {
    errors,
    async goto(url) {
      const loaded = new Promise<void>((resolve) => session.on('Page.loadEventFired', () => resolve()))
      await session.send('Page.navigate', { url })
      await loaded
    },
    evaluate,
    async waitFor(expression, timeoutMs = CALL_TIMEOUT_MS) {
      const deadline = Date.now() + timeoutMs
      while (!(await evaluate<boolean>(`Boolean(${expression})`))) {
        if (errors.length > 0) throw new Error(`The page failed while loading:\n${errors.join('\n')}`)
        if (Date.now() > deadline) throw new Error(`Timed out waiting for ${expression}.`)
        await wait(POLL_MS)
      }
    },
  }
}

/**
 * The port the browser chose for DevTools: it writes it to DevToolsActivePort
 * in its profile. Never a fixed port, so another browser already listening
 * there can't be driven, or closed, by mistake.
 */
function readActivePort(profile: string): number | null {
  try {
    const port = Number(readFileSync(join(profile, 'DevToolsActivePort'), 'utf8').split('\n')[0])
    return Number.isInteger(port) && port > 0 ? port : null
  } catch {
    return null // not written yet
  }
}

/** Starts the browser headless with GPU rendering, in a throwaway profile. */
export async function launchHeadless(): Promise<HeadlessBrowser> {
  const profile = mkdtempSync(join(tmpdir(), 'device-stills-'))
  const args = [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--hide-scrollbars',
    '--enable-gpu',
    '--ignore-gpu-blocklist',
    ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []),
    'about:blank',
  ]
  const child = spawn(findBrowser(), args, { stdio: 'ignore' })
  let startError: Error | null = null
  child.on('error', (error) => {
    startError = error
  })
  const deadline = Date.now() + START_TIMEOUT_MS
  let port = readActivePort(profile)
  while (port === null) {
    if (startError !== null || Date.now() > deadline) {
      child.kill()
      throw new Error(`The browser did not start${startError ? `: ${(startError as Error).message}` : '.'}`)
    }
    await wait(POLL_MS)
    port = readActivePort(profile)
  }
  const base = `http://127.0.0.1:${port}`
  const { webSocketDebuggerUrl: browserUrl } = await getJson<{ webSocketDebuggerUrl: string }>(`${base}/json/version`)

  return {
    newPage: (viewport) => openPage(base, viewport),
    async close() {
      try {
        const browser = await connect(browserUrl)
        await browser.send('Browser.close').catch(() => undefined)
        browser.close()
      } catch {
        // Killed below either way.
      }
      // Always ours to stop: never leave an orphaned browser behind.
      child.kill()
      await wait(500)
      try {
        rmSync(profile, { recursive: true, force: true, maxRetries: 3 })
      } catch {
        // The browser can hold a file in its profile for a moment; the temp folder is harmless if left.
      }
    },
  }
}
