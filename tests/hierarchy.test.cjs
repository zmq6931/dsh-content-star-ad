'use strict'
// Static render test for the Content_Star panel hierarchy (no DOM, no browser).
// Loads client.js with a tiny React stub, feeds a saved state through the same
// loadFromHost() path the browser uses, then walks the element tree the panel returns.

const fs = require('fs')
const path = require('path')
const vm = require('vm')

const source = fs.readFileSync(path.join(__dirname, '..', 'client.js'), 'utf8')

function createReact() {
  const createElement = (type, props, ...children) => ({
    type,
    props: props || {},
    children: children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false && child !== true),
  })
  return {
    createElement,
    Fragment: 'Fragment',
    useState: (initial) => {
      let value = typeof initial === 'function' ? initial() : initial
      const set = (next) => { value = typeof next === 'function' ? next(value) : next }
      return [value, set]
    },
    useMemo: (factory) => factory(),
    useCallback: (fn) => fn,
    useEffect: () => {},
    useRef: (value) => ({ current: value }),
    useSyncExternalStore: (subscribe, get) => get(),
  }
}

function createStorage() {
  const values = new Map()
  return {
    getItem: (key) => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => { values.set(key, String(value)) },
    removeItem: (key) => { values.delete(key) },
  }
}

async function loadPlugin(state, storage) {
  let captured = null
  const document = {
    getElementById: () => null,
    createElement: () => ({ id: '', textContent: '', parentNode: null }),
    head: { appendChild: () => {} },
  }
  const window = {
    __ModuleLoader__: { load: (spec) => { captured = spec } },
    localStorage: storage,
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
    location: { href: 'http://localhost/' },
  }
  const fetchStub = async (url) => {
    if (String(url).endsWith('/content-star-ad/state')) {
      return { ok: true, status: 200, text: async () => JSON.stringify({ ok: true, state }) }
    }
    throw new Error('unexpected fetch ' + url)
  }
  const ctx = vm.createContext({
    window,
    document,
    fetch: fetchStub,
    console,
    setTimeout,
    clearTimeout,
    crypto: { randomUUID: () => 'uuid-test' },
    localStorage: storage,
  })
  vm.runInContext(source, ctx, { filename: 'client.js' })
  if (captured === null) throw new Error('module loader was not called')
  const plugin = captured.factory((name) => {
    if (name === 'react') return createReact()
    throw new Error('unexpected require ' + name)
  })

  const components = {}
  const slotCtx = {
    effect: (fn) => { try { fn() } catch { /* DOM-only effects are out of scope here */ } },
    locale: { register: () => {}, bind: () => undefined },
    slots: {
      inject: (name, fn) => fn(),
      register: (options, component) => { components[options.name] = component; return () => {} },
    },
    sidebarRightTabs: { register: () => () => {} },
    contextMenus: undefined,
    uiWorkspace: {
      openSession: () => {},
      openWorkspace: async () => {},
    },
  }
  plugin.apply(slotCtx)
  await new Promise((resolve) => setTimeout(resolve, 0))
  return { components }
}

const STATE = {
  version: 2,
  categories: [{ id: 'cat-mcp', name: 'MCP', shape: 'diamond', color: '#ff7a59', createdAt: 1 }],
  stars: [
    { id: 'ws-cad', type: 'workspace', targetId: 'ws-cad-demo', categoryId: 'cat-mcp', title: 'Cad2016_Demo', createdAt: 1 },
    { id: 'sess-ref', type: 'session', targetId: 's1', categoryId: 'cat-mcp', title: 'ref', createdAt: 1 },
    { id: 'ws-navis', type: 'workspace', targetId: 'ws-navis', categoryId: 'cat-mcp', title: 'Navis_MCP', createdAt: 1 },
  ],
}
const SESSIONS = {
  byId: {
    s1: { displayTitle: 'ref CADMCP', updatedAt: 100 },
    s2: { displayTitle: 'another', updatedAt: 50 },
    s9: { displayTitle: 'navis chat', updatedAt: 80 },
  },
}
const WORKSPACES = {
  items: [
    { workspaceId: 'ws-cad-demo', title: 'Cad2016_Demo', path: 'C:\\Cad2016_Demo', sessionIds: ['s1', 's2'] },
    { workspaceId: 'ws-navis', title: 'Navis_MCP', path: 'C:\\Navis_MCP', sessionIds: ['s9'] },
  ],
  archivedSessionIds: [],
}

function translate(key, params) {
  const text = {
    'row.workspaceToggle': 'Show or hide the {count} starred session(s) in {title}',
    'row.workspaceToggleOn': 'Collapse {title}',
    'row.workspaceToggleOff': 'Expand {title}',
    'row.openSession': 'Open session: {title}',
    'row.openWorkspace': 'Open latest session in workspace: {title}',
    'row.current': 'Current',
    'row.kind.session': 'Session',
    'row.kind.workspace': 'Workspace',
    'row.edit': 'Edit star',
  }
  let value = text[key] || key
  if (params) for (const [name, replacement] of Object.entries(params)) value = value.replace('{' + name + '}', String(replacement))
  return value
}

function walk(node, visit) {
  if (node === null || node === undefined || node === false || node === true) return
  if (Array.isArray(node)) { for (const child of node) walk(child, visit); return }
  if (typeof node !== 'object') return
  visit(node)
  if (node.children) for (const child of node.children) walk(child, visit)
}

const textOf = (node) => {
  if (node === null || node === undefined || node === false || node === true) return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (typeof node !== 'object') return ''
  return (node.children || []).map(textOf).join('')
}

const byClass = (tree, className) => {
  const found = []
  walk(tree, (node) => {
    if (typeof node.props.className === 'string' && node.props.className.split(/\s+/).includes(className)) found.push(node)
  })
  return found
}

function assert(condition, message) {
  if (!condition) throw new Error('ASSERT: ' + message)
}

async function main() {
  // 1. Expanded: the workspace with a starred session is a parent, the session nests below.
  const storage = createStorage()
  const { components } = await loadPlugin(STATE, storage)
  const Panel = components['sidebar.right.pane.tab']
  assert(typeof Panel === 'function', 'panel component registered')
  const props = {
    t: translate,
    sessionId: 'other-session',
    useSessions: (selector) => selector(SESSIONS),
    useWorkspaces: (selector) => selector(WORKSPACES),
  }
  const tree = Panel(props)

  const groups = byClass(tree, 'dcsa-ws-group')
  assert(groups.length === 1, 'exactly one workspace group, got ' + groups.length)
  const groupRow = byClass(tree, 'dcsa-ws-parent')[0]
  assert(groupRow !== undefined, 'workspace parent row exists')
  const toggle = byClass(groupRow, 'dcsa-ws-caret-btn')
  assert(toggle.length === 1, 'one workspace toggle')
  assert(toggle[0].props['aria-expanded'] === 'true', 'group starts expanded')
  assert(toggle[0].props['aria-label'] === 'Collapse Cad2016_Demo', 'toggle label names the workspace: ' + toggle[0].props['aria-label'])
  assert(toggle[0].props.title === 'Show or hide the 1 starred session(s) in Cad2016_Demo', 'toggle title has count: ' + toggle[0].props.title)
  const openGrouped = byClass(groupRow, 'dcsa-star-main')
  assert(openGrouped.length === 1, 'grouped workspace has its label element')
  assert(openGrouped[0].type === 'div', 'grouped workspace label is not a clickable button')
  assert(openGrouped[0].props.onClick === undefined, 'grouped workspace label has no click handler')
  const children = byClass(tree, 'dcsa-ws-children')
  assert(children.length === 1, 'one children container')
  assert(byClass(children[0], 'dcsa-star-row').length === 1, 'one nested session row')
  assert(textOf(children[0]).includes('ref CADMCP'), 'nested session title shown')

  const allRows = byClass(tree, 'dcsa-star-row')
  assert(allRows.length === 3, 'three rows in the category: one workspace parent, one nested session, one plain workspace, got ' + allRows.length)
  const plainWorkspace = allRows.find((row) => textOf(row).includes('Navis_MCP'))
  assert(plainWorkspace !== undefined, 'workspace without starred sessions stays a normal row')
  assert(byClass(plainWorkspace, 'dcsa-ws-caret-btn').length === 0, 'plain workspace is not a toggle')
  const plainMain = plainWorkspace.children.find((child) => child.props && child.props.className === 'dcsa-star-main')
  assert(plainMain !== undefined && String(plainMain.props['aria-label']).startsWith('Open latest session in workspace'), 'plain workspace keeps its open action')

  // The starred session appears once, nested, not at the top level of the category body.
  const categoryBody = byClass(tree, 'dcsa-cat-body')[0]
  const topLevelRows = categoryBody.children.filter((child) => typeof child === 'object' && child !== null && String(child.props && child.props.className).includes('dcsa-star-row'))
  const topLevelTitles = topLevelRows.map(textOf).join(' | ')
  assert(!topLevelTitles.includes('ref CADMCP'), 'session is not also listed at top level: ' + topLevelTitles)

  // 2. The grouped workspace label is inert; only its caret expands or collapses.
  const storedBeforeOpen = storage.getItem('dsh-content-star-ad:collapsed-workspaces')
  assert(openGrouped[0].props.onClick === undefined, 'grouped workspace label ignores clicks')
  assert(storage.getItem('dsh-content-star-ad:collapsed-workspaces') === storedBeforeOpen, 'clicking the label does not change collapse state')
  let stopped = 0
  toggle[0].props.onClick({ stopPropagation: () => { stopped += 1 } })
  assert(stopped === 1, 'caret click stops propagation')
  assert(storage.getItem('dsh-content-star-ad:collapsed-workspaces') === JSON.stringify(['ws-cad']), 'caret click writes collapsed state')

  // Collapsed state hides children and flips the arrow.
  const collapsedTree = Panel(props)
  assert(byClass(collapsedTree, 'dcsa-ws-children').length === 0, 'collapsed group renders no children')
  const collapsedToggle = byClass(collapsedTree, 'dcsa-ws-caret-btn')[0]
  assert(collapsedToggle.props['aria-expanded'] === 'false', 'collapsed group is aria-expanded=false')
  assert(collapsedToggle.props['aria-label'] === 'Expand Cad2016_Demo', 'collapsed label asks to expand')
  collapsedToggle.props.onClick({ stopPropagation: () => {} })
  assert(storage.getItem('dsh-content-star-ad:collapsed-workspaces') === '[]', 'second caret click expands again')

  // 3. A session whose workspace is not starred stays a top-level row.
  const bare = {
    version: 2,
    categories: STATE.categories,
    stars: [{ id: 'sess-alone', type: 'session', targetId: 's1', categoryId: 'cat-mcp', title: 'x', createdAt: 1 }],
  }
  const third = await loadPlugin(bare, createStorage())
  const bareTree = third.components['sidebar.right.pane.tab'](props)
  assert(byClass(bareTree, 'dcsa-ws-group').length === 0, 'no group without a workspace star')
  assert(byClass(bareTree, 'dcsa-star-row').length === 1, 'bare session is still listed')

  // 4. Starred sessions under a workspace are sorted alphabetically by display title.
  const sortedState = {
    version: 2,
    categories: STATE.categories,
    stars: [
      { id: 'ws-sort', type: 'workspace', targetId: 'ws-sort', categoryId: 'cat-mcp', title: 'Sorted workspace', createdAt: 1 },
      { id: 'sess-z', type: 'session', targetId: 'sz', categoryId: 'cat-mcp', title: 'Zulu', createdAt: 2 },
      { id: 'sess-a', type: 'session', targetId: 'sa', categoryId: 'cat-mcp', title: 'alpha', createdAt: 3 },
      { id: 'sess-b', type: 'session', targetId: 'sb', categoryId: 'cat-mcp', title: 'Beta', createdAt: 4 },
    ],
  }
  const sortedSessions = {
    byId: {
      sz: { displayTitle: 'Zulu' },
      sa: { displayTitle: 'alpha' },
      sb: { displayTitle: 'Beta' },
    },
  }
  const sortedWorkspaces = {
    items: [{ workspaceId: 'ws-sort', title: 'Sorted workspace', path: 'C:\\\\sorted', sessionIds: ['sz', 'sa', 'sb'] }],
    archivedSessionIds: [],
  }
  const sortedPlugin = await loadPlugin(sortedState, createStorage())
  const sortedTree = sortedPlugin.components['sidebar.right.pane.tab']({
    ...props,
    useSessions: (selector) => selector(sortedSessions),
    useWorkspaces: (selector) => selector(sortedWorkspaces),
  })
  const sortedChildren = byClass(sortedTree, 'dcsa-ws-children')[0]
  const sortedTitles = byClass(sortedChildren, 'dcsa-star-title').map(textOf)
  assert(JSON.stringify(sortedTitles) === JSON.stringify(['alpha', 'Beta', 'Zulu']),
    'workspace session children sort alphabetically: ' + JSON.stringify(sortedTitles))

  // 5. Stand-alone session rows without a workspace parent sort by display title too.
  const flatState = {
    version: 2,
    categories: STATE.categories,
    stars: [
      { id: 'flat-z', type: 'session', targetId: 'fz', categoryId: 'cat-mcp', title: 'Zulu', createdAt: 1 },
      { id: 'flat-a', type: 'session', targetId: 'fa', categoryId: 'cat-mcp', title: 'alpha', createdAt: 2 },
      { id: 'flat-b', type: 'session', targetId: 'fb', categoryId: 'cat-mcp', title: 'Beta', createdAt: 3 },
    ],
  }
  const flatSessions = {
    byId: {
      fz: { displayTitle: 'Zulu' },
      fa: { displayTitle: 'alpha' },
      fb: { displayTitle: 'Beta' },
    },
  }
  const flatWorkspaces = { items: [], archivedSessionIds: [] }
  const flatPlugin = await loadPlugin(flatState, createStorage())
  const flatTree = flatPlugin.components['sidebar.right.pane.tab']({
    ...props,
    useSessions: (selector) => selector(flatSessions),
    useWorkspaces: (selector) => selector(flatWorkspaces),
  })
  const flatTitles = byClass(flatTree, 'dcsa-star-title').map(textOf)
  assert(JSON.stringify(flatTitles) === JSON.stringify(['alpha', 'Beta', 'Zulu']),
    'stand-alone session rows sort alphabetically: ' + JSON.stringify(flatTitles))

  console.log('PASS: workspace > session hierarchy, alphabetical session rows, collapse state, plain-workspace fallback')
}

main().catch((error) => { console.error(error.stack || error); process.exit(1) })
