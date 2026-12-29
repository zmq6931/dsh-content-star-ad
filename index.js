// DSH-Content-Star-ad - host half.
//
// The browser half owns the Content_Star UI. This half stores its one small JSON
// document in the active DSH profile so the stars survive reloads and restarts.

import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'

export const name = 'dsh-content-star-ad'
export const inject = ['webServer']

/** Route prefix owned by this plugin. */
export const PREFIX = '/content-star-ad'

/** Durable state lives next to the other profile files, never inside the bundle. */
export const STATE_PATH = join(
  process.env.DSH_PROFILE_DIR
    || join(homedir(), '.dsh', 'profiles', process.env.DSH_PROFILE || 'desktop'),
  'content-star-ad.json',
)

const MAX_BODY_BYTES = 512 * 1024
const STATE_VERSION = 2
const DEFAULT_SHAPE = 'star'
const DEFAULT_COLOR = '#f6b94d'
const SHAPES = new Set(['star', 'circle', 'square', 'diamond', 'triangle', 'hexagon', 'heart', 'spark'])
const TYPES = new Set(['session', 'workspace'])
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/

class RequestError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

function emptyState() {
  return { version: STATE_VERSION, categories: [], stars: [] }
}

function cleanId(value) {
  return typeof value === 'string' ? value.trim().slice(0, 200) : ''
}

/** Build a bounded, plain JSON document from whatever was stored or posted. */
export function normalizeState(input) {
  const source = input !== null && typeof input === 'object' ? input : {}
  const categories = []
  const categoryIds = new Set()
  const categoryById = new Map()
  const rawCategories = Array.isArray(source.categories) ? source.categories : []

  for (const candidate of rawCategories) {
    if (candidate === null || typeof candidate !== 'object') continue
    const id = cleanId(candidate.id)
    const name = typeof candidate.name === 'string' ? candidate.name.trim().slice(0, 60) : ''
    if (id === '' || name === '' || categoryIds.has(id)) continue
    categoryIds.add(id)
    const category = {
      id,
      name,
      shape: SHAPES.has(candidate.shape) ? candidate.shape : null,
      color: typeof candidate.color === 'string' && HEX_COLOR.test(candidate.color)
        ? candidate.color.toLowerCase()
        : null,
      createdAt: Number.isFinite(candidate.createdAt) ? candidate.createdAt : 0,
    }
    categories.push(category)
    categoryById.set(id, category)
  }

  const stars = []
  const seenTargets = new Set()
  const seenIds = new Set()
  const rawStars = Array.isArray(source.stars) ? source.stars : []

  for (const candidate of rawStars) {
    if (candidate === null || typeof candidate !== 'object') continue
    const id = cleanId(candidate.id)
    const type = candidate.type
    const targetId = cleanId(candidate.targetId)
    if (id === '' || !TYPES.has(type) || targetId === '' || seenIds.has(id)) continue
    const targetKey = type + '\u0000' + targetId
    if (seenTargets.has(targetKey)) continue
    seenIds.add(id)
    seenTargets.add(targetKey)
    const categoryId = categoryIds.has(candidate.categoryId) ? candidate.categoryId : null
    const category = categoryId === null ? null : categoryById.get(categoryId)
    // Older files kept a shape and color on every star. The first star of a
    // category supplies that category's one appearance during migration.
    if (category !== null) {
      if (category.shape === null && SHAPES.has(candidate.shape)) category.shape = candidate.shape
      if (category.color === null && typeof candidate.color === 'string' && HEX_COLOR.test(candidate.color)) {
        category.color = candidate.color.toLowerCase()
      }
    }
    const title = typeof candidate.title === 'string' ? candidate.title.slice(0, 300) : ''
    stars.push({
      id,
      type,
      targetId,
      categoryId,
      title,
      createdAt: Number.isFinite(candidate.createdAt) ? candidate.createdAt : 0,
    })
  }

  for (const category of categories) {
    if (category.shape === null) category.shape = DEFAULT_SHAPE
    if (category.color === null) category.color = DEFAULT_COLOR
  }
  return { version: STATE_VERSION, categories, stars }
}

function sendJson(res, status, value) {
  res.statusCode = status
  res.setHeader('content-type', 'application/json; charset=utf-8')
  res.setHeader('cache-control', 'no-store')
  res.end(JSON.stringify(value))
}

function fail(res, status, code, message) {
  sendJson(res, status, { ok: false, error: { code, message } })
}

function isLoopbackHostname(hostname) {
  if (hostname === 'localhost' || hostname === '[::1]' || hostname === '::1') return true
  const parts = hostname.split('.')
  return parts.length === 4
    && parts[0] === '127'
    && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255)
}

/** The state file is private to the local DSH page, not a general network API. */
function isTrustedRequest(req) {
  const rawHost = req.headers.host
  if (typeof rawHost !== 'string' || rawHost === '') return false
  let hostUrl
  try {
    hostUrl = new URL('http://' + rawHost)
  } catch {
    return false
  }
  if (!isLoopbackHostname(hostUrl.hostname)) return false
  if (req.headers['sec-fetch-site'] === 'cross-site') return false
  const origin = req.headers.origin
  if (origin === undefined) return true
  try {
    return new URL(origin).host === hostUrl.host
  } catch {
    return false
  }
}

async function readBody(req) {
  const chunks = []
  let bytes = 0
  for await (const chunk of req) {
    bytes += chunk.length
    if (bytes > MAX_BODY_BYTES) throw new RequestError(413, 'too-large', 'state is too large')
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

async function readState() {
  try {
    const raw = await readFile(STATE_PATH, 'utf8')
    try {
      return normalizeState(JSON.parse(raw))
    } catch {
      throw new RequestError(500, 'state-unreadable', 'The saved Content_Star data is not valid JSON.')
    }
  } catch (error) {
    if (error && error.code === 'ENOENT') return emptyState()
    throw error
  }
}

async function writeState(state) {
  await mkdir(dirname(STATE_PATH), { recursive: true })
  const temporary = STATE_PATH + '.tmp-' + process.pid + '-' + Date.now()
  await writeFile(temporary, JSON.stringify(state, null, 2) + '\n', 'utf8')
  await rename(temporary, STATE_PATH)
}

// The client already serializes saves. This extra chain also protects a profile
// opened by two windows at the same time from interleaved temporary files.
let writeChain = Promise.resolve()
function commitState(state) {
  const result = writeChain.then(() => writeState(state), () => writeState(state))
  writeChain = result.then(() => undefined, () => undefined)
  return result
}

async function handle(req, res) {
  if (!isTrustedRequest(req)) {
    fail(res, 403, 'forbidden', 'only the local DSH page may use Content_Star state')
    return
  }
  let url
  try {
    url = new URL(req.url || '/', 'http://127.0.0.1')
  } catch {
    fail(res, 400, 'bad-url', 'invalid URL')
    return
  }

  if (url.pathname === PREFIX + '/state') {
    if (req.method === 'GET') {
      sendJson(res, 200, { ok: true, state: await readState() })
      return
    }
    if (req.method === 'PUT' || req.method === 'POST') {
      let body
      try {
        body = JSON.parse(await readBody(req))
      } catch (error) {
        if (error instanceof RequestError) throw error
        throw new RequestError(400, 'bad-json', 'request body must be JSON')
      }
      if (body === null || typeof body !== 'object' || body.state === null || typeof body.state !== 'object') {
        throw new RequestError(400, 'state-required', 'the request must contain a state object')
      }
      const state = normalizeState(body.state)
      await commitState(state)
      sendJson(res, 200, { ok: true, state })
      return
    }
    res.setHeader('allow', 'GET, PUT, POST')
    fail(res, 405, 'method-not-allowed', 'method not allowed')
    return
  }

  fail(res, 404, 'not-found', 'unknown route')
}

export function apply(ctx) {
  ctx.effect(() => ctx.webServer.register({
    kind: 'prefix',
    path: PREFIX,
    handler: async (req, res) => {
      try {
        await handle(req, res)
      } catch (error) {
        if (res.headersSent) {
          res.end()
          return
        }
        if (error instanceof RequestError) {
          fail(res, error.status, error.code, error.message)
        } else {
          console.error('[dsh-content-star-ad] request failed:', error && error.stack ? error.stack : error)
          fail(res, 500, 'internal', 'Content_Star could not access its saved data.')
        }
      }
    },
  }), 'dsh-content-star-ad: state route')
}

export { emptyState }
