// DSH-Content-Star-ad — browser half.
//
// A right-sidebar Content_Star tab, a colored marker on session rows, a star action
// on each session row, and "Add to Content_Star" entries in the shared context menus.

window.__ModuleLoader__.load({
  id: 'dsh-content-star-ad',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    //#region contract
    const NS = 'contentStarAd'
    const PREFIX = '/content-star-ad'
    const TAB_ID = 'dsh-content-star-ad/panel'
    const TAB_KIND = 'contentstar'
    const GUIDE_ENTRY_ID = 'my-star'
    const CLIENT_VERSION = '0.2.2'
    const DEFAULT_SHAPE = 'star'
    const DEFAULT_COLOR = '#f6b94d'
    const COLLAPSE_KEY = 'dsh-content-star-ad:collapsed'
    const COLLAPSED_WORKSPACES_KEY = 'dsh-content-star-ad:collapsed-workspaces'
    const FILTER_KEY = 'dsh-content-star-ad:hidden-categories'
    const HEX_COLOR = /^#[0-9a-fA-F]{6}$/
    const CATEGORY_NAME_COLLATOR = typeof Intl === 'object' && typeof Intl.Collator === 'function'
      ? new Intl.Collator('zh-Hans-CN', { sensitivity: 'base', numeric: true })
      : null

    function compareCategoryNames(left, right) {
      const compared = CATEGORY_NAME_COLLATOR === null
        ? String(left.name).localeCompare(String(right.name))
        : CATEGORY_NAME_COLLATOR.compare(String(left.name), String(right.name))
      if (compared !== 0) return compared
      return left.id < right.id ? -1 : left.id > right.id ? 1 : 0
    }
    //#endregion

    //#region shapes and colors
    const SHAPE_DRAWINGS = {
      star: () => h('path', {
        d: 'M12 2.7l2.88 5.84 6.44.94-4.66 4.54 1.1 6.42L12 17.4l-5.76 3.04 1.1-6.42L2.68 9.48l6.44-.94z',
      }),
      circle: () => h('circle', { cx: 12, cy: 12, r: 8.4 }),
      square: () => h('rect', { x: 4, y: 4, width: 16, height: 16, rx: 2.4 }),
      diamond: () => h('path', { d: 'M12 2.5L21.5 12 12 21.5 2.5 12z' }),
      triangle: () => h('path', { d: 'M12 3.8L21.2 19.6H2.8z' }),
      hexagon: () => h('path', { d: 'M12 2.4l8.3 4.8v9.6L12 21.6l-8.3-4.8V7.2z' }),
      heart: () => h('path', {
        d: 'M12 20.6C10.6 19.3 3.5 14.4 3.5 9.2A4.7 4.7 0 0 1 12 6.4a4.7 4.7 0 0 1 8.5 2.8c0 5.2-7.1 10.1-8.5 11.4z',
      }),
      spark: () => h('path', { d: 'M12 2.3l2.55 7.15L21.7 12l-7.15 2.55L12 21.7l-2.55-7.15L2.3 12l7.15-2.55z' }),
    }

    const SHAPES = [
      ['star', 'shape.star'],
      ['circle', 'shape.circle'],
      ['square', 'shape.square'],
      ['diamond', 'shape.diamond'],
      ['triangle', 'shape.triangle'],
      ['hexagon', 'shape.hexagon'],
      ['heart', 'shape.heart'],
      ['spark', 'shape.spark'],
    ].map(([id, labelKey]) => ({ id, labelKey }))
    const SHAPE_IDS = new Set(SHAPES.map((shape) => shape.id))

    const COLORS = [
      ['coral', '#ff7a7a'],
      ['amber', '#f6b94d'],
      ['gold', '#f5d76e'],
      ['lime', '#a3df68'],
      ['green', '#57d49a'],
      ['teal', '#3dd6c6'],
      ['sky', '#55c2ff'],
      ['blue', '#6f9cff'],
      ['violet', '#a78bfa'],
      ['pink', '#f18dc0'],
      ['peach', '#ff9f68'],
      ['slate', '#a0a5b1'],
    ].map(([id, hex]) => ({ id, hex, labelKey: 'color.' + id }))

    function ShapeIcon(props) {
      const draw = SHAPE_DRAWINGS[props.shape] || SHAPE_DRAWINGS.star
      const size = props.size || 16
      return h('svg', {
        className: props.className,
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: props.color || 'currentColor',
        'aria-hidden': 'true',
        focusable: 'false',
        style: props.style || { display: 'block', flex: '0 0 auto' },
      }, draw())
    }

    function StarOutlineIcon(props) {
      const size = props.size || 15
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.6,
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
        style: { display: 'block', flex: '0 0 auto' },
      }, h('path', {
        d: 'M12 3.3l2.7 5.5 6.05.88-4.38 4.27 1.03 6.03L12 17.14l-5.4 2.84 1.03-6.03L3.25 9.68l6.05-.88z',
      }))
    }

    function WorkspaceKindIcon(props) {
      const size = props.size || 13
      return h('svg', {
        className: 'dcsa-kind-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinejoin: 'round',
        strokeLinecap: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      }, h('path', {
        d: 'M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z',
        fill: 'currentColor',
        fillOpacity: 0.2,
      }))
    }

    function SessionKindIcon(props) {
      const size = props.size || 13
      return h('svg', {
        className: 'dcsa-kind-icon',
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinejoin: 'round',
        strokeLinecap: 'round',
        'aria-hidden': 'true',
        focusable: 'false',
      }, h('path', {
        d: 'M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z',
      }), h('circle', { cx: 8, cy: 11.5, r: 1.1, fill: 'currentColor', stroke: 'none' }),
      h('circle', { cx: 12, cy: 11.5, r: 1.1, fill: 'currentColor', stroke: 'none' }),
      h('circle', { cx: 16, cy: 11.5, r: 1.1, fill: 'currentColor', stroke: 'none' }))
    }
    //#endregion

    //#region copy
    const EN = {
      'tab.title': 'Content_Star',
      'guide.title': 'Content_Star',
      'guide.description': 'Your colored star list for sessions and workspaces.',
      'panel.count': 'Stars: {count}',
      'panel.countFiltered': 'Stars: {shown} / {total}',
      'panel.newCategory': 'New category',
      'filter.button': 'Filter',
      'filter.title': 'Show categories',
      'filter.description': 'Check a category to show it. Changes take effect immediately.',
      'filter.selectAll': 'Select all',
      'filter.selectNone': 'Clear all',
      'filter.emptyTitle': 'No categories shown',
      'filter.emptyBody': 'Open Filter to choose which categories are visible.',
      'filter.noCategories': 'No categories yet.',
      'common.save': 'Save',
      'common.cancel': 'Cancel',
      'common.add': 'Add',
      'common.edit': 'Edit',
      'common.delete': 'Delete',
      'common.retry': 'Retry',
      'category.namePlaceholder': 'Category name',
      'category.uncategorized': 'Uncategorized',
      'category.empty': 'No stars here yet.',
      'category.rename': 'Rename',
      'category.edit': 'Edit category',
      'category.editAria': 'Edit category {name}',
      'category.deleteAria': 'Delete category {name}',
      'category.deleteQuestion': 'Delete "{name}"? Its stars move to Uncategorized.',
      'category.error.empty': 'Enter a category name.',
      'category.error.duplicate': 'A category with that name already exists.',
      'category.error.tooLong': 'That category name is too long.',
      'category.error.missing': 'That category no longer exists.',
      'editor.addTitle': 'Add to Content_Star',
      'editor.editTitle': 'Edit Content_Star',
      'editor.category': 'Category',
      'editor.categoryName': 'Category name',
      'editor.shape': 'Shape',
      'editor.color': 'Color',
      'editor.fixedHint': 'All stars in a category share its name, shape, and color. Changes here update the whole category.',
      'editor.lockedHint': 'This session is under a categorized workspace. Only “{name}” can be used.',
      'editor.sessionSyncHint': 'Saving will also change this workspace and its {count} starred session(s) to “{name}”.',
      'editor.workspaceSyncHint': 'Saving will also change all {count} starred session(s) in this workspace to “{name}”.',
      'editor.unifyWarningTitle': 'Unify starred sessions?',
      'editor.unifyWarning': 'This workspace has {count} starred session(s) in {kinds} categories: {names}. Unify them all as “{target}”?',
      'editor.unifyConfirm': 'Unify and save',
      'editor.newCategory': 'New category…',
      'editor.remove': 'Remove star',
      'editor.customColor': 'Custom color',
      'editor.kind.session': 'Session',
      'editor.kind.workspace': 'Workspace',
      'row.edit': 'Edit star',
      'row.editAria': 'Edit star: {title}',
      'row.addAria': 'Add to Content_Star: {title}',
      'row.openSession': 'Open session: {title}',
      'row.openWorkspace': 'Open latest session in workspace: {title}',
      'row.archived': 'Archived',
      'row.missing': 'Not found',
      'row.archivedHint': 'Archived. Restore it in the left sidebar before opening.',
      'row.missingHint': 'This target no longer exists. Edit the star to remove it.',
      'row.kind.session': 'Session',
      'row.kind.workspace': 'Workspace',
      'row.markerAria': 'Content_Star: {category}',
      'row.current': 'Current',
      'row.workspaceToggle': 'Show or hide the {count} starred session(s) in {title}',
      'row.workspaceToggleOn': 'Collapse {title}',
      'row.workspaceToggleOff': 'Expand {title}',
      'menu.add': 'Add to Content_Star…',
      'menu.edit': 'Edit Content_Star…',
      'menu.starMenu': 'Star actions',
      'menu.renameSession': 'Rename session…',
      'menu.renameWorkspace': 'Rename workspace…',
      'rename.title.session': 'Rename session',
      'rename.title.workspace': 'Rename workspace',
      'rename.note.session': 'This changes the session title everywhere in DSH.',
      'rename.note.workspace': 'This changes the workspace name everywhere in DSH.',
      'rename.field': 'Name',
      'rename.error.empty': 'Enter a name.',
      'rename.working': 'Renaming…',
      'empty.title': 'No stars yet',
      'empty.body': 'In the left sidebar, hover a session row and click the star button. You can also use the … menu on a session or workspace, or right-click one, and choose Add to Content_Star.',
      'status.loading': 'Loading Content_Star…',
      'status.loadError': 'Content_Star could not load its saved data.',
      'status.saveError': 'Changes could not be saved.',
      'status.notSaved': 'Not saved',
      'status.saving': 'Saving…',
      'status.saved': 'Saved in this DSH profile',
      'status.openError': 'Could not open that target.',
      'shape.star': 'Star',
      'shape.circle': 'Circle',
      'shape.square': 'Square',
      'shape.diamond': 'Diamond',
      'shape.triangle': 'Triangle',
      'shape.hexagon': 'Hexagon',
      'shape.heart': 'Heart',
      'shape.spark': 'Spark',
      'color.coral': 'Coral',
      'color.amber': 'Amber',
      'color.gold': 'Gold',
      'color.lime': 'Lime',
      'color.green': 'Green',
      'color.teal': 'Teal',
      'color.sky': 'Sky blue',
      'color.blue': 'Blue',
      'color.violet': 'Violet',
      'color.pink': 'Pink',
      'color.peach': 'Peach',
      'color.slate': 'Slate',
    }

    const ZH = {
      'tab.title': 'Content_Star',
      'guide.title': 'Content_Star',
      'guide.description': '用形状和颜色收藏 session 和 workspace。',
      'panel.count': '已收藏 {count} 项',
      'panel.countFiltered': '已显示 {shown} / {total} 项',
      'panel.newCategory': '新建分类',
      'filter.button': '筛选',
      'filter.title': '显示分类',
      'filter.description': '勾选即显示，取消勾选即隐藏；修改立即生效。',
      'filter.selectAll': '全选',
      'filter.selectNone': '全不选',
      'filter.emptyTitle': '当前没有显示的分类',
      'filter.emptyBody': '打开「筛选」选择要显示的类别。',
      'filter.noCategories': '还没有分类。',
      'common.save': '保存',
      'common.cancel': '取消',
      'common.add': '添加',
      'common.edit': '编辑',
      'common.delete': '删除',
      'common.retry': '重试',
      'category.namePlaceholder': '分类名称',
      'category.uncategorized': '未分类',
      'category.empty': '这个分类里还没有 Star。',
      'category.rename': '重命名',
      'category.edit': '编辑分类',
      'category.editAria': '编辑分类 {name}',
      'category.deleteAria': '删除分类 {name}',
      'category.deleteQuestion': '删除“{name}”？里面的 Star 会移到未分类。',
      'category.error.empty': '请输入分类名称。',
      'category.error.duplicate': '已经有同名分类了。',
      'category.error.tooLong': '分类名称太长了。',
      'category.error.missing': '这个分类已经不存在了。',
      'editor.addTitle': '添加到 Content_Star',
      'editor.editTitle': '编辑 Content_Star',
      'editor.category': '分类',
      'editor.categoryName': '分类名称',
      'editor.shape': '形状',
      'editor.color': '颜色',
      'editor.fixedHint': '同一分类下的 Star 共用名称、形状和颜色；这里的修改会更新整个分类。',
      'editor.lockedHint': '这个 session 所在 workspace 已有分类，只能使用「{name}」。',
      'editor.sessionSyncHint': '保存会同时把 workspace 和它下面 {count} 个已标星 session 改成「{name}」。',
      'editor.workspaceSyncHint': '保存会同时把这个 workspace 下 {count} 个已标星 session 改成「{name}」。',
      'editor.unifyWarningTitle': '统一已标星 session 的分类？',
      'editor.unifyWarning': '这个 workspace 下有 {count} 个已标星 session，分属 {kinds} 个分类（{names}）。要把它们全部统一为「{target}」吗？',
      'editor.unifyConfirm': '统一并保存',
      'editor.newCategory': '新建分类…',
      'editor.remove': '移除 Star',
      'editor.customColor': '自定义颜色',
      'editor.kind.session': 'session',
      'editor.kind.workspace': 'workspace',
      'row.edit': '编辑 Star',
      'row.editAria': '编辑 Star：{title}',
      'row.addAria': '添加到 Content_Star：{title}',
      'row.openSession': '打开 session：{title}',
      'row.openWorkspace': '打开 workspace 的最近 session：{title}',
      'row.archived': '已归档',
      'row.missing': '找不到',
      'row.archivedHint': '已归档。请先在左侧栏恢复，再打开。',
      'row.missingHint': '这个对象已经不存在了。可以编辑 Star 后移除。',
      'row.kind.session': 'session',
      'row.kind.workspace': 'workspace',
      'row.markerAria': 'Content_Star：{category}',
      'row.current': '当前',
      'row.workspaceToggle': '展开或收起 {title} 下的 {count} 个已标星 session',
      'row.workspaceToggleOn': '收起 {title}',
      'row.workspaceToggleOff': '展开 {title}',
      'menu.add': '添加到 Content_Star…',
      'menu.edit': '编辑 Content_Star…',
      'menu.starMenu': 'Star 操作',
      'menu.renameSession': '重命名 session…',
      'menu.renameWorkspace': '重命名 workspace…',
      'rename.title.session': '重命名 session',
      'rename.title.workspace': '重命名 workspace',
      'rename.note.session': '这会修改该 session 在 DSH 各处的标题。',
      'rename.note.workspace': '这会修改该 workspace 在 DSH 各处的名字。',
      'rename.field': '名称',
      'rename.error.empty': '请输入名称。',
      'rename.working': '正在重命名…',
      'empty.title': '还没有 Star',
      'empty.body': '在左侧栏把鼠标移到 session 行上，点星形按钮；也可以用 session 或 workspace 的“…”菜单，或者右键，选“添加到 Content_Star”。',
      'status.loading': '正在读取 Content_Star…',
      'status.loadError': 'Content_Star 无法读取已保存的数据。',
      'status.saveError': '改动没有保存成功。',
      'status.notSaved': '尚未保存',
      'status.saving': '正在保存…',
      'status.saved': '已保存在当前 DSH profile',
      'status.openError': '无法打开这个对象。',
      'shape.star': '星形',
      'shape.circle': '圆形',
      'shape.square': '方形',
      'shape.diamond': '菱形',
      'shape.triangle': '三角',
      'shape.hexagon': '六边形',
      'shape.heart': '爱心',
      'shape.spark': '四角星',
      'color.coral': '珊瑚',
      'color.amber': '琥珀',
      'color.gold': '金黄',
      'color.lime': '青柠',
      'color.green': '翠绿',
      'color.teal': '青绿',
      'color.sky': '天蓝',
      'color.blue': '蓝色',
      'color.violet': '紫罗兰',
      'color.pink': '粉红',
      'color.peach': '蜜桃',
      'color.slate': '岩灰',
    }

    function makeText(bound) {
      return function text(key, params) {
        let value
        if (typeof bound === 'function') {
          try {
            value = bound(key, params)
          } catch {
            value = undefined
          }
        }
        if (typeof value !== 'string') value = EN[key] === undefined ? key : EN[key]
        if (params === undefined) return value
        return value.replace(/\{(\w+)\}/g, (match, name) => (
          params[name] === undefined ? match : String(params[name])
        ))
      }
    }

    let activeText = makeText(undefined)

    function translator(props) {
      return props && typeof props.t === 'function' ? makeText(props.t) : activeText
    }
    //#endregion

    //#region store
    let runtime = null
    let snapshot = {
      phase: 'initial',
      data: { version: 2, categories: [], stars: [] },
      loadError: null,
      save: 'idle',
      saveError: null,
      editor: null,
      renameDialog: null,
    }
    let editorSeq = 0
    let idSeq = 0
    let saveSeq = 0
    let saveChain = Promise.resolve()
    const listeners = new Set()

    function getSnapshot() {
      return snapshot
    }

    function subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    }

    function publish(patch) {
      snapshot = { ...snapshot, ...patch }
      for (const listener of Array.from(listeners)) {
        try {
          listener()
        } catch {
          // One stale subscriber must not stop the others.
        }
      }
    }

    function useAppSnapshot() {
      return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
    }

    function newId(prefix) {
      idSeq += 1
      try {
        if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
          return prefix + '-' + crypto.randomUUID()
        }
      } catch {
        // Fall through to the local counter.
      }
      return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10) + '-' + idSeq
    }

    function messageOf(error) {
      if (error === null || error === undefined) return ''
      if (typeof error === 'string') return error
      if (typeof error.message === 'string' && error.message !== '') return error.message
      return String(error)
    }

    function normalizeColor(value) {
      return typeof value === 'string' && HEX_COLOR.test(value) ? value.toLowerCase() : DEFAULT_COLOR
    }

    function normalizeData(raw) {
      const source = raw !== null && typeof raw === 'object' ? raw : {}
      const categories = []
      const categoryIds = new Set()
      const categoryById = new Map()
      const rawCategories = Array.isArray(source.categories) ? source.categories : []
      for (const candidate of rawCategories) {
        if (candidate === null || typeof candidate !== 'object') continue
        const id = typeof candidate.id === 'string' ? candidate.id.trim().slice(0, 200) : ''
        const name = typeof candidate.name === 'string' ? candidate.name.trim().slice(0, 60) : ''
        if (id === '' || name === '' || categoryIds.has(id)) continue
        categoryIds.add(id)
        const category = {
          id,
          name,
          shape: SHAPE_IDS.has(candidate.shape) ? candidate.shape : null,
          color: typeof candidate.color === 'string' && HEX_COLOR.test(candidate.color)
            ? candidate.color.toLowerCase()
            : null,
          createdAt: Number.isFinite(candidate.createdAt) ? candidate.createdAt : 0,
        }
        categories.push(category)
        categoryById.set(id, category)
      }
      const stars = []
      const seenIds = new Set()
      const seenTargets = new Set()
      const rawStars = Array.isArray(source.stars) ? source.stars : []
      for (const candidate of rawStars) {
        if (candidate === null || typeof candidate !== 'object') continue
        const id = typeof candidate.id === 'string' ? candidate.id.trim().slice(0, 200) : ''
        const type = candidate.type
        const targetId = typeof candidate.targetId === 'string' ? candidate.targetId.trim().slice(0, 200) : ''
        if (id === '' || (type !== 'session' && type !== 'workspace') || targetId === '' || seenIds.has(id)) continue
        const targetKey = type + '\u0000' + targetId
        if (seenTargets.has(targetKey)) continue
        seenIds.add(id)
        seenTargets.add(targetKey)
        const categoryId = categoryIds.has(candidate.categoryId) ? candidate.categoryId : null
        const category = categoryId === null ? null : categoryById.get(categoryId)
        // Version 1 stored appearance on every star. Adopt the first star's
        // appearance for its category so each category settles on one style.
        if (category !== null) {
          if (category.shape === null && SHAPE_IDS.has(candidate.shape)) category.shape = candidate.shape
          if (category.color === null && typeof candidate.color === 'string' && HEX_COLOR.test(candidate.color)) {
            category.color = candidate.color.toLowerCase()
          }
        }
        stars.push({
          id,
          type,
          targetId,
          categoryId,
          title: typeof candidate.title === 'string' ? candidate.title.slice(0, 300) : '',
          createdAt: Number.isFinite(candidate.createdAt) ? candidate.createdAt : 0,
        })
      }
      for (const category of categories) {
        if (category.shape === null) category.shape = DEFAULT_SHAPE
        if (category.color === null) category.color = DEFAULT_COLOR
      }
      return { version: 2, categories, stars }
    }

    function appearanceOfCategory(category) {
      if (category === null || category === undefined) return { shape: DEFAULT_SHAPE, color: DEFAULT_COLOR }
      return {
        shape: SHAPE_IDS.has(category.shape) ? category.shape : DEFAULT_SHAPE,
        color: normalizeColor(category.color),
      }
    }

    function appearanceOfStar(data, star) {
      if (star === null || star === undefined || star.categoryId === null) return appearanceOfCategory(null)
      return appearanceOfCategory(data.categories.find((category) => category.id === star.categoryId))
    }

    function findStar(data, type, targetId) {
      return data.stars.find((star) => star.type === type && star.targetId === targetId)
    }

    function workspaceSnapshotItems() {
      try {
        const workspaces = runtime && runtime.workspaces
        const list = workspaces && workspaces.list
        const snapshot = list && typeof list.getSnapshot === 'function' ? list.getSnapshot() : undefined
        return snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
      } catch {
        return []
      }
    }

    function workspaceSessionIdSet(workspaceId) {
      const view = workspaceSnapshotItems().find((item) => String(item.workspaceId) === String(workspaceId))
      const ids = view && Array.isArray(view.sessionIds) ? view.sessionIds : []
      return new Set(ids.map((id) => String(id)))
    }

    function sessionStarsInWorkspace(data, workspaceId) {
      const members = workspaceSessionIdSet(workspaceId)
      return data.stars.filter((star) => star.type === 'session' && members.has(String(star.targetId)))
    }

    async function readJsonResponse(response) {
      const text = await response.text()
      let payload = null
      try {
        payload = text === '' ? null : JSON.parse(text)
      } catch {
        payload = null
      }
      if (!response.ok || payload === null || payload.ok !== true) {
        let message = payload && payload.error && payload.error.message
        if (typeof message !== 'string' || message === '') message = response.statusText || ('HTTP ' + response.status)
        throw new Error(message)
      }
      return payload
    }

    async function loadFromHost() {
      publish({ phase: 'loading', loadError: null })
      try {
        const response = await fetch(PREFIX + '/state', {
          headers: { accept: 'application/json' },
          cache: 'no-store',
        })
        const payload = await readJsonResponse(response)
        publish({
          phase: 'ready',
          data: normalizeData(payload.state),
          loadError: null,
          save: 'idle',
          saveError: null,
        })
      } catch (error) {
        publish({ phase: 'error', loadError: messageOf(error) })
      }
    }

    function scheduleSave() {
      saveSeq += 1
      const request = saveSeq
      publish({ save: 'saving', saveError: null })
      saveChain = saveChain.then(async () => {
        try {
          const response = await fetch(PREFIX + '/state', {
            method: 'PUT',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ state: snapshot.data }),
          })
          await readJsonResponse(response)
          if (request === saveSeq) publish({ save: 'saved', saveError: null })
        } catch (error) {
          if (request === saveSeq) publish({ save: 'error', saveError: messageOf(error) })
        }
      })
      return saveChain
    }

    function retrySave() {
      if (snapshot.phase !== 'ready') return
      scheduleSave()
    }

    function commit(nextData) {
      const normalized = normalizeData(nextData)
      publish({ data: normalized })
      scheduleSave()
    }

    function checkCategoryName(name, exceptId) {
      const clean = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : ''
      if (clean === '') return { ok: false, reason: 'empty' }
      if (clean.length > 40) return { ok: false, reason: 'tooLong' }
      const lower = clean.toLocaleLowerCase()
      if (snapshot.data.categories.some((category) => (
        category.id !== exceptId && category.name.toLocaleLowerCase() === lower
      ))) return { ok: false, reason: 'duplicate' }
      return { ok: true, name: clean }
    }

    function addCategory(name, shape, color) {
      const checked = checkCategoryName(name)
      if (!checked.ok) return checked
      const category = {
        id: newId('category'),
        name: checked.name,
        ...appearanceOfCategory({ shape, color }),
        createdAt: Date.now(),
      }
      commit({ ...snapshot.data, categories: [...snapshot.data.categories, category] })
      return { ok: true, category }
    }

    function updateCategory(id, name, shape, color) {
      const checked = checkCategoryName(name, id)
      if (!checked.ok) return checked
      if (!snapshot.data.categories.some((category) => category.id === id)) {
        return { ok: false, reason: 'missing' }
      }
      const appearance = appearanceOfCategory({ shape, color })
      commit({
        ...snapshot.data,
        categories: snapshot.data.categories.map((category) => (
          category.id === id ? { ...category, name: checked.name, ...appearance } : category
        )),
      })
      return { ok: true }
    }

    function deleteCategory(id) {
      commit({
        ...snapshot.data,
        categories: snapshot.data.categories.filter((category) => category.id !== id),
        stars: snapshot.data.stars.map((star) => (
          star.categoryId === id ? { ...star, categoryId: null } : star
        )),
      })
    }

    function materializeUncategorized(name, shape, color) {
      const checked = checkCategoryName(name)
      if (!checked.ok) return checked
      const category = {
        id: newId('category'),
        name: checked.name,
        ...appearanceOfCategory({ shape, color }),
        createdAt: Date.now(),
      }
      commit({
        ...snapshot.data,
        categories: [...snapshot.data.categories, category],
        stars: snapshot.data.stars.map((star) => (
          star.categoryId === null ? { ...star, categoryId: category.id } : star
        )),
      })
      return { ok: true, category }
    }

    function saveStar(target, fields) {
      const data = snapshot.data
      const existing = findStar(data, target.type, target.targetId)
      const categoryId = data.categories.some((category) => category.id === fields.categoryId)
        ? fields.categoryId
        : null
      const title = typeof target.title === 'string' ? target.title.slice(0, 300) : ''
      if (existing) {
        commit({
          ...data,
          stars: data.stars.map((star) => (
            star.id === existing.id
              ? { ...star, categoryId, title: title || star.title }
              : star
          )),
        })
        return existing.id
      }
      const star = {
        id: newId('star'),
        type: target.type,
        targetId: target.targetId,
        categoryId,
        title,
        createdAt: Date.now(),
      }
      commit({ ...data, stars: [...data.stars, star] })
      return star.id
    }

    function assignCategoryToWorkspaceGroup(workspaceId, categoryId) {
      const members = workspaceSessionIdSet(workspaceId)
      const data = snapshot.data
      let changed = false
      const stars = data.stars.map((star) => {
        const inGroup = (star.type === 'workspace' && String(star.targetId) === String(workspaceId))
          || (star.type === 'session' && members.has(String(star.targetId)))
        if (!inGroup || star.categoryId === categoryId) return star
        changed = true
        return { ...star, categoryId }
      })
      if (changed) commit({ ...data, stars })
      return changed
    }

    function removeStar(id) {
      commit({ ...snapshot.data, stars: snapshot.data.stars.filter((star) => star.id !== id) })
    }

    function openStarEditor(target) {
      editorSeq += 1
      publish({ editor: { ...target, key: editorSeq } })
    }

    function closeStarEditor() {
      if (snapshot.editor !== null) publish({ editor: null })
    }

    function openRenameDialog(request) {
      editorSeq += 1
      publish({ renameDialog: { ...request, key: editorSeq } })
    }

    function closeRenameDialog() {
      if (snapshot.renameDialog !== null) publish({ renameDialog: null })
    }

    function readCollapsed() {
      try {
        const raw = window.localStorage.getItem(COLLAPSE_KEY)
        const parsed = raw === null ? [] : JSON.parse(raw)
        return new Set(Array.isArray(parsed) ? parsed.filter((value) => typeof value === 'string') : [])
      } catch {
        return new Set()
      }
    }

    function writeCollapsed(value) {
      try {
        window.localStorage.setItem(COLLAPSE_KEY, JSON.stringify(Array.from(value)))
      } catch {
        // Collapsing is a convenience, never a reason to fail an edit.
      }
    }

    function readCollapsedWorkspaces() {
      try {
        const raw = window.localStorage.getItem(COLLAPSED_WORKSPACES_KEY)
        const parsed = raw === null ? [] : JSON.parse(raw)
        return new Set(Array.isArray(parsed) ? parsed.filter((value) => typeof value === 'string') : [])
      } catch {
        return new Set()
      }
    }

    function writeCollapsedWorkspaces(value) {
      try {
        window.localStorage.setItem(COLLAPSED_WORKSPACES_KEY, JSON.stringify(Array.from(value)))
      } catch {
        // Collapsing is a convenience, never a reason to fail an edit.
      }
    }

    function readHiddenCategories() {
      try {
        const raw = window.localStorage.getItem(FILTER_KEY)
        const parsed = raw === null ? [] : JSON.parse(raw)
        return new Set(Array.isArray(parsed) ? parsed.filter((value) => typeof value === 'string') : [])
      } catch {
        return new Set()
      }
    }

    function writeHiddenCategories(value) {
      try {
        window.localStorage.setItem(FILTER_KEY, JSON.stringify(Array.from(value)))
      } catch {
        // The filter still works for this mount when localStorage is unavailable.
      }
    }

    let hiddenCategoriesSnapshot = null
    const hiddenCategoriesListeners = new Set()

    function getHiddenCategoriesSnapshot() {
      if (hiddenCategoriesSnapshot === null) hiddenCategoriesSnapshot = readHiddenCategories()
      return hiddenCategoriesSnapshot
    }

    function subscribeHiddenCategories(listener) {
      hiddenCategoriesListeners.add(listener)
      return () => {
        hiddenCategoriesListeners.delete(listener)
      }
    }

    function updateHiddenCategories(updater) {
      const previous = getHiddenCategoriesSnapshot()
      const next = typeof updater === 'function' ? updater(previous) : updater
      if (next === previous) return
      hiddenCategoriesSnapshot = next
      writeHiddenCategories(next)
      for (const listener of Array.from(hiddenCategoriesListeners)) {
        try {
          listener()
        } catch {
          // One stale panel must not stop the others from syncing.
        }
      }
    }
    //#endregion

    //#region navigation
    function revealMyStarAfterSession(sessionId) {
      const sidebar = runtime && runtime.sidebarRight
      if (sidebar === undefined || sidebar === null || typeof sidebar.openTab !== 'function') return
      const deadline = Date.now() + 8000
      const mounted = sidebar.mounted
      const attempt = () => {
        try {
          if (mounted === undefined || mounted === null || typeof mounted.getSnapshot !== 'function') return false
          if (mounted.getSnapshot() !== sessionId) return false
          sidebar.openTab(TAB_KIND, { revealIfOpened: false })
          return true
        } catch {
          return false
        }
      }
      if (attempt()) return
      const tick = () => {
        if (attempt()) return
        if (Date.now() > deadline) return
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick)
        else setTimeout(tick, 32)
      }
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(tick)
      else setTimeout(tick, 32)
    }

    let sidebarRevealGeneration = 0

    function waitFor(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms))
    }

    function findDrawerRow(key) {
      const rows = document.querySelectorAll('[data-row-key]')
      for (const row of rows) {
        if (row.getAttribute('data-row-key') === key) return row
      }
      return null
    }

    function scrollableAncestor(row) {
      const marked = row.closest('[data-sidebar-scrollport]')
      if (marked !== null) return marked
      let node = row.parentElement
      while (node !== null) {
        const overflowY = window.getComputedStyle(node).overflowY
        if (overflowY === 'auto' || overflowY === 'scroll') return node
        node = node.parentElement
      }
      return null
    }

    function revealSidebarRow(row) {
      const port = scrollableAncestor(row)
      const box = row.getBoundingClientRect()
      if (port === null) {
        row.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })
        return
      }
      const view = port.getBoundingClientRect()
      const alreadyVisible = box.height > 0 && box.top >= view.top && box.bottom <= view.bottom
      if (alreadyVisible) return
      const reduceMotion = typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      row.scrollIntoView({
        block: 'center',
        inline: 'nearest',
        behavior: reduceMotion ? 'auto' : 'smooth',
      })
    }

    function owningWorkspaceIdFromItems(items, sessionId) {
      if (sessionId === null || sessionId === undefined) return null
      const targetId = String(sessionId)
      const owner = Array.isArray(items)
        ? items.find((item) => Array.isArray(item.sessionIds) && item.sessionIds.includes(targetId))
        : undefined
      return owner === undefined ? null : String(owner.workspaceId)
    }

    function ownerWorkspaceForSession(sessionId) {
      try {
        const workspaces = runtime && runtime.workspaces
        const list = workspaces && workspaces.list
        const snapshot = list && typeof list.getSnapshot === 'function' ? list.getSnapshot() : undefined
        const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
        return owningWorkspaceIdFromItems(items, sessionId)
      } catch {
        return null
      }
    }

    /**
     * Match the Session row that the left sidebar marks as current, including
     * its top-level ancestor for a side or subagent conversation.
     */
    function currentSidebarSessionId(sessions) {
      if (sessions === undefined || sessions === null || sessions.byId === undefined || sessions.byId === null) {
        return null
      }
      const byId = sessions.byId
      let session = Object.values(byId).find((row) => (
        row && row.retainedBy && Number(row.retainedBy.mainView) > 0
      ))
      if (session === undefined) return null
      const seen = new Set()
      while ((session.origin === 'subagent' || session.origin === 'side')
        && session.parentId !== undefined && session.parentId !== null && !seen.has(session.id)) {
        seen.add(session.id)
        const parent = byId[session.parentId]
        if (parent === undefined) break
        session = parent
      }
      return session.id === undefined || session.id === null ? null : String(session.id)
    }

    /**
     * Bring the row of a session opened from Content_Star into the left sidebar.
     * Expansion and "Show more" are clicked through the sidebar's own rows so
     * the host remains the owner of its grouping, ordering, and watermarks.
     */
    async function revealSessionInSidebar(sessionId) {
      sidebarRevealGeneration += 1
      const generation = sidebarRevealGeneration
      const started = Date.now()
      let ownerId = null
      let nextActionAt = 0
      while (Date.now() - started < 12000) {
        if (generation !== sidebarRevealGeneration) return
        const row = findDrawerRow('session:' + sessionId)
        if (row !== null) {
          if (row.getAttribute('aria-selected') === 'true' || Date.now() - started > 2500) {
            revealSidebarRow(row)
            return
          }
          await waitFor(80)
          continue
        }
        if (ownerId === null) ownerId = ownerWorkspaceForSession(sessionId)
        if (ownerId !== null && Date.now() >= nextActionAt) {
          const workspaceRow = findDrawerRow('workspace:' + ownerId)
          if (workspaceRow !== null && workspaceRow.getAttribute('aria-expanded') === 'false') {
            workspaceRow.click()
            nextActionAt = Date.now() + 250
            await waitFor(100)
            continue
          }
          const overflow = findDrawerRow('overflow:' + ownerId)
          if (overflow !== null && overflow.getAttribute('aria-expanded') !== 'true') {
            overflow.click()
            nextActionAt = Date.now() + 250
            await waitFor(100)
            continue
          }
        }
        await waitFor(100)
      }
    }

    function jumpToSession(sessionId) {
      const workspace = runtime && runtime.uiWorkspace
      if (workspace === undefined || workspace === null || typeof workspace.openSession !== 'function') {
        console.error('[dsh-content-star-ad] uiWorkspace.openSession is unavailable')
        return false
      }
      try {
        workspace.openSession(sessionId)
      } catch (error) {
        console.error('[dsh-content-star-ad] could not open the session', error)
        return false
      }
      revealMyStarAfterSession(sessionId)
      void revealSessionInSidebar(sessionId)
      return true
    }

    function latestSessionForWorkspace(workspace, sessions, workspaces) {
      if (workspace === undefined || workspace === null || !Array.isArray(workspace.sessionIds)) return undefined
      const archived = new Set(workspaces.archivedSessionIds || [])
      let best
      for (const id of workspace.sessionIds) {
        if (archived.has(id)) continue
        const row = sessions && sessions.byId ? sessions.byId[id] : undefined
        if (row === undefined || row === null || row.blank === true) continue
        if (row.origin === 'subagent' || row.origin === 'side') continue
        if (best === undefined || Number(row.updatedAt) > Number(best.updatedAt)) best = row
      }
      if (best === undefined) return undefined
      return best.id !== undefined ? best.id : best.sessionId
    }

    async function openWorkspaceStar(workspaceId, sessions, workspaces) {
      const workspace = workspaces.items.find((entry) => String(entry.workspaceId) === String(workspaceId))
      if (workspace === undefined) throw new Error('workspace not found')
      const latest = latestSessionForWorkspace(workspace, sessions, workspaces)
      if (latest !== undefined) {
        if (!jumpToSession(latest)) throw new Error('could not open session')
        return
      }
      const ui = runtime && runtime.uiWorkspace
      if (ui === undefined || ui === null || typeof ui.openWorkspace !== 'function') {
        throw new Error('uiWorkspace.openWorkspace is unavailable')
      }
      await ui.openWorkspace(workspace.workspaceId)
      const sidebar = runtime.sidebarRight
      const mounted = sidebar && sidebar.mounted
      const current = mounted && typeof mounted.getSnapshot === 'function' ? mounted.getSnapshot() : undefined
      if (typeof current === 'string' && current !== '') revealMyStarAfterSession(current)
    }

    async function renameStarTarget(type, targetId, title) {
      if (type === 'session') {
        const sessions = runtime && runtime.sessions
        if (sessions === undefined || sessions === null || typeof sessions.using !== 'function') {
          throw new Error('Session rename is unavailable')
        }
        const result = await sessions.using(
          targetId,
          { source: 'workspaceOperation' },
          (reference) => reference.binding.session.rename(title),
        )
        if (result === undefined || result === null || result.ok !== true) {
          throw new Error(result && result.error && result.error.message ? result.error.message : 'Rename failed')
        }
        return
      }
      const workspaces = runtime && runtime.workspaces
      if (workspaces === undefined || workspaces === null || typeof workspaces.rename !== 'function') {
        throw new Error('Workspace rename is unavailable')
      }
      await workspaces.rename(targetId, title)
    }
    //#endregion

    //#region presentational helpers
    function describeStar(star, sessions, workspaces) {
      const byId = sessions && sessions.byId ? sessions.byId : {}
      const items = workspaces && Array.isArray(workspaces.items) ? workspaces.items : []
      if (star.type === 'session') {
        const row = byId[star.targetId]
        const archived = !!(workspaces && Array.isArray(workspaces.archivedSessionIds)
          && workspaces.archivedSessionIds.includes(star.targetId))
        const owner = items.find((workspace) => (
          Array.isArray(workspace.sessionIds) && workspace.sessionIds.includes(star.targetId)
        ))
        const fallback = star.title || star.targetId
        return {
          kind: 'session',
          title: row && row.displayTitle ? row.displayTitle : fallback,
          subtitle: owner ? (owner.title || owner.path || '') : (row && row.cwd ? row.cwd : ''),
          exists: row !== undefined,
          archived,
          disabled: row === undefined || archived,
        }
      }
      const workspace = items.find((entry) => String(entry.workspaceId) === star.targetId)
      return {
        kind: 'workspace',
        title: workspace ? (workspace.title || workspace.path || star.targetId) : (star.title || star.targetId),
        subtitle: workspace ? (workspace.path || '') : '',
        exists: workspace !== undefined,
        archived: false,
        disabled: workspace === undefined,
      }
    }

    function addToSet(previous, key) {
      const next = new Set(previous)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    }
    //#endregion

    //#region workspace row decorations
    // DSH has no public slot beside a workspace name, so these two decorations
    // follow the stable data-row-key that ui-workspace puts on each row. The
    // records are re-synchronized after store changes and after sidebar renders.
    const SVG_NS = 'http://www.w3.org/2000/svg'
    const WORKSPACE_MARKER_CLASS = 'dcsa-workspace-marker'
    const WORKSPACE_ACTION_CLASS = 'dcsa-workspace-star-action'
    let workspaceDecorSeq = 0

    function makeShapeSvgNode(shape, color, size) {
      const description = (SHAPE_DRAWINGS[shape] || SHAPE_DRAWINGS.star)()
      const svg = document.createElementNS(SVG_NS, 'svg')
      svg.setAttribute('width', String(size))
      svg.setAttribute('height', String(size))
      svg.setAttribute('viewBox', '0 0 24 24')
      svg.setAttribute('fill', color || 'currentColor')
      svg.setAttribute('aria-hidden', 'true')
      svg.setAttribute('focusable', 'false')
      svg.style.display = 'block'
      svg.style.flex = '0 0 auto'
      const child = document.createElementNS(SVG_NS, description.type)
      for (const [name, value] of Object.entries(description.props || {})) {
        if (name === 'children' || value === undefined || value === null || typeof value === 'object') continue
        child.setAttribute(name, String(value))
      }
      svg.appendChild(child)
      return svg
    }

    function makeOutlineStarSvgNode(size) {
      const svg = document.createElementNS(SVG_NS, 'svg')
      svg.setAttribute('width', String(size))
      svg.setAttribute('height', String(size))
      svg.setAttribute('viewBox', '0 0 24 24')
      svg.setAttribute('fill', 'none')
      svg.setAttribute('stroke', 'currentColor')
      svg.setAttribute('stroke-width', '1.6')
      svg.setAttribute('stroke-linejoin', 'round')
      svg.setAttribute('aria-hidden', 'true')
      svg.setAttribute('focusable', 'false')
      svg.style.display = 'block'
      svg.style.flex = '0 0 auto'
      const path = document.createElementNS(SVG_NS, 'path')
      path.setAttribute('d', 'M12 3.3l2.7 5.5 6.05.88-4.38 4.27 1.03 6.03L12 17.14l-5.4 2.84 1.03-6.03L3.25 9.68l6.05-.88z')
      svg.appendChild(path)
      return svg
    }

    function installWorkspaceDecorations() {
      if (typeof document === 'undefined' || document === null) return () => {}
      workspaceDecorSeq += 1
      const owner = 'dcsa-workspace-' + workspaceDecorSeq
      let active = true
      let scheduled = false
      let timer = null

      const ownMarkers = () => Array.from(document.querySelectorAll(
        '.' + WORKSPACE_MARKER_CLASS + '[data-dcsa-owner="' + owner + '"]',
      ))
      const ownActions = () => Array.from(document.querySelectorAll(
        'button.' + WORKSPACE_ACTION_CLASS + '[data-dcsa-owner="' + owner + '"]',
      ))
      const rowTitle = (row) => {
        const node = row.querySelector('[class*="_title"]')
        if (node !== null && typeof node.textContent === 'string') return node.textContent.trim()
        return ''
      }

      function sync() {
        scheduled = false
        timer = null
        if (!active) return
        const workspaceStars = new Map()
        for (const star of snapshot.data.stars) {
          if (star.type === 'workspace') workspaceStars.set(star.targetId, star)
        }
        const markers = new Map(ownMarkers().map((node) => [node.getAttribute('data-dcsa-target'), node]))
        const actions = new Map(ownActions().map((node) => [node.getAttribute('data-dcsa-target'), node]))
        const rows = Array.from(document.querySelectorAll('[data-row-key^="workspace:"]'))
        for (const row of rows) {
          const key = row.getAttribute('data-row-key') || ''
          const workspaceId = key.slice('workspace:'.length)
          if (workspaceId === '') continue
          const star = workspaceStars.get(workspaceId)
          const title = rowTitle(row) || (star && star.title) || activeText('editor.kind.workspace')

          if (star !== undefined) {
            const category = snapshot.data.categories.find((entry) => entry.id === star.categoryId)
            const appearance = appearanceOfStar(snapshot.data, star)
            const label = activeText('row.markerAria', {
              category: category ? category.name : activeText('category.uncategorized'),
            })
            const signature = star.id + '|' + appearance.shape + '|' + appearance.color + '|' + label
            const text = row.querySelector('[class*="_projectText"]')
            let marker = markers.get(workspaceId)
            markers.delete(workspaceId)
            if (text !== null) {
              if (marker === undefined || marker.getAttribute('data-dcsa-signature') !== signature
                || marker.previousElementSibling !== text) {
                if (marker !== undefined) marker.remove()
                marker = document.createElement('span')
                marker.className = WORKSPACE_MARKER_CLASS
                marker.setAttribute('data-dcsa-owner', owner)
                marker.setAttribute('data-dcsa-target', workspaceId)
                marker.setAttribute('data-dcsa-signature', signature)
                marker.setAttribute('role', 'img')
                marker.setAttribute('aria-label', label)
                marker.title = label
                marker.appendChild(makeShapeSvgNode(appearance.shape, appearance.color, 13))
                text.after(marker)
              }
            } else if (marker !== undefined) {
              marker.remove()
            }
          } else if (markers.has(workspaceId)) {
            const marker = markers.get(workspaceId)
            markers.delete(workspaceId)
            marker.remove()
          }

          const actionContainer = row.querySelector('[class*="_rowActions"]')
          if (actionContainer === null) continue
          let button = actions.get(workspaceId)
          actions.delete(workspaceId)
          if (button !== undefined && button.parentNode !== actionContainer) {
            button.remove()
            button = undefined
          }
          if (button === undefined) {
            button = document.createElement('button')
            button.type = 'button'
            button.className = 'dcsa-row-action ' + WORKSPACE_ACTION_CLASS
            button.setAttribute('data-dcsa-owner', owner)
            button.setAttribute('data-dcsa-target', workspaceId)
            button.appendChild(makeOutlineStarSvgNode(15))
            button.addEventListener('click', (event) => {
              event.preventDefault()
              event.stopPropagation()
              openStarEditor({
                type: 'workspace',
                targetId: workspaceId,
                title: rowTitle(row) || activeText('editor.kind.workspace'),
              })
            })
            actionContainer.appendChild(button)
          }
          const label = star !== undefined
            ? activeText('row.editAria', { title })
            : activeText('row.addAria', { title })
          if (button.getAttribute('aria-label') !== label) button.setAttribute('aria-label', label)
          const tooltip = activeText(star !== undefined ? 'menu.edit' : 'menu.add')
          if (button.getAttribute('title') !== tooltip) button.setAttribute('title', tooltip)
        }
        for (const marker of markers.values()) marker.remove()
        for (const button of actions.values()) button.remove()
      }

      function schedule() {
        if (!active || scheduled) return
        scheduled = true
        timer = setTimeout(sync, 60)
      }

      const observer = new MutationObserver(schedule)
      observer.observe(document.body, { childList: true, subtree: true })
      const unsubscribe = subscribe(schedule)
      schedule()
      return () => {
        active = false
        if (timer !== null) clearTimeout(timer)
        observer.disconnect()
        unsubscribe()
        for (const node of ownMarkers()) node.remove()
        for (const node of ownActions()) node.remove()
      }
    }
    //#endregion

    //#region styles
    const CSS = `
.dcsa-panel{height:100%;box-sizing:border-box;overflow-y:auto;padding:14px 14px 24px;color:var(--dsw-alias-label-primary,#ededed);font-family:inherit;font-size:13px;line-height:1.45}
.dcsa-panel-inner{max-width:760px;margin:0 auto;display:flex;flex-direction:column;gap:12px}
.dcsa-head{display:flex;align-items:flex-start;gap:8px}
.dcsa-head-main{display:flex;align-items:center;gap:9px;min-width:0;flex:1}
.dcsa-filter-wrap{position:relative;flex:0 0 auto}
.dcsa-filter-btn[aria-expanded="true"]{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.16))}
.dcsa-filter-popover{position:absolute;top:calc(100% + 7px);right:0;z-index:30;display:flex;flex-direction:column;gap:9px;width:min(300px,calc(100vw - 28px));max-height:min(65vh,440px);overflow:auto;box-sizing:border-box;padding:12px;border:1px solid var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:12px;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#222));color:var(--dsw-alias-label-primary,#ededed);box-shadow:0 12px 35px rgba(0,0,0,.35);font-size:12px;line-height:1.4;text-align:left}
.dcsa-filter-title{margin:0;font-size:13px;font-weight:600}
.dcsa-filter-desc{margin:3px 0 0;font-size:11px;line-height:1.45;color:var(--dsw-alias-label-tertiary,#999)}
.dcsa-filter-actions{display:flex;gap:6px}
.dcsa-filter-actions .dcsa-btn{height:26px;padding:0 8px;font-size:11.5px}
.dcsa-filter-list{display:flex;flex-direction:column;gap:1px;border-top:1px solid var(--dsw-alias-border-l1,rgba(140,140,140,.22));padding-top:5px}
.dcsa-filter-option{display:flex;align-items:center;gap:7px;min-height:29px;padding:3px 4px;border-radius:6px;cursor:pointer}
.dcsa-filter-option:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.dcsa-filter-option input{flex:0 0 auto;margin:0;accent-color:var(--dsw-alias-brand-primary,#4c8dff)}
.dcsa-filter-glyph{display:inline-flex;align-items:center;justify-content:center;flex:0 0 16px;width:16px}
.dcsa-filter-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dcsa-filter-count{flex:0 0 auto;font-size:10.5px;line-height:17px;padding:0 5px;border-radius:999px;color:var(--dsw-alias-label-tertiary,#999);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12))}
.dcsa-filter-empty{padding:5px 4px;color:var(--dsw-alias-label-tertiary,#999);font-size:11.5px}
.dcsa-logo{width:35px;height:35px;flex:0 0 35px;display:flex;align-items:center;justify-content:center;border-radius:10px;background:color-mix(in srgb,#f6b94d 15%,transparent)}
.dcsa-title{margin:0;font-size:19px;font-weight:650;line-height:1.2;letter-spacing:.1px}
.dcsa-sub{margin:3px 0 0;font-size:11.5px;color:var(--dsw-alias-label-tertiary,#999)}
.dcsa-btn{height:28px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary,#ededed);font:inherit;font-size:12px;line-height:1;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;white-space:nowrap;box-sizing:border-box}
.dcsa-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.16))}
.dcsa-btn:disabled{opacity:.45;cursor:default}
.dcsa-btn-primary{background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary,#2f6feb));border-color:transparent;color:var(--dsw-alias-label-primary-foreground,#fff)}
.dcsa-btn-primary:hover{background:var(--dsw-alias-button-primary-hover,var(--dsw-alias-brand-primary,#2f6feb))}
.dcsa-btn-danger{color:var(--dsw-alias-state-error-primary,#e05252)}
.dcsa-btn:focus-visible,.dcsa-text-btn:focus-visible,.dcsa-cat-toggle:focus-visible,.dcsa-star-main:focus-visible,.dcsa-edit-star:focus-visible,.dcsa-row-action:focus-visible,.dcsa-ws-caret-btn:focus-visible,.dcsa-shape-btn:focus-visible,.dcsa-color-btn:focus-visible,.dcsa-input:focus-visible,.dcsa-select:focus-visible,.dcsa-dialog:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,#4c8dff);outline-offset:1px}
.dcsa-input{height:28px;min-width:0;flex:1 1 150px;box-sizing:border-box;padding:0 8px;border:1px solid var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:7px;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1,#1e1e1e));color:var(--dsw-alias-label-primary,#ededed);font:inherit;font-size:12.5px}
.dcsa-input::placeholder{color:var(--dsw-alias-label-tertiary,#999)}
.dcsa-select{height:32px;width:100%;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:8px;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1,#1e1e1e));color:var(--dsw-alias-label-primary,#ededed);padding:0 8px;font:inherit;font-size:12.5px}
.dcsa-name-form{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.dcsa-category-form{display:flex;flex-direction:column;align-items:stretch;gap:10px}
.dcsa-cat-form-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.dcsa-cat-edit .dcsa-category-form{padding:2px 0 4px}
.dcsa-new-cat .dcsa-category-form{padding:0}
.dcsa-new-cat-inline .dcsa-category-form{padding:9px;border:1px solid var(--dsw-alias-border-l1,rgba(140,140,140,.22));border-radius:10px;background:var(--dsw-alias-bg-layer-1,#202020)}
.dcsa-fixed-hint{margin:2px 0 0;color:var(--dsw-alias-label-tertiary,#999);font-size:11px;line-height:1.5}
.dcsa-form-error{flex-basis:100%;color:var(--dsw-alias-state-error-primary,#e05252);font-size:11.5px}
.dcsa-unify-warning{display:flex;flex-direction:column;gap:7px;padding:10px 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d99626) 45%,transparent);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d99626) 10%,var(--dsw-alias-bg-layer-1,#202020));font-size:12px;line-height:1.5}
.dcsa-unify-title{margin:0;font-weight:600}
.dcsa-unify-text{margin:0;color:var(--dsw-alias-label-secondary,#bbb)}
.dcsa-unify-warning .dcsa-confirm-actions{justify-content:flex-end}
.dcsa-new-cat{padding:10px;border:1px solid var(--dsw-alias-border-l1,rgba(140,140,140,.22));border-radius:10px;background:var(--dsw-alias-bg-layer-1,#202020)}
.dcsa-banner{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:8px;background:var(--dsw-alias-bg-layer-1,#202020);font-size:12px}
.dcsa-banner-error{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#e05252) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary,#e05252) 10%,var(--dsw-alias-bg-layer-1,#202020));color:var(--dsw-alias-state-error-primary,#e05252)}
.dcsa-banner-text{flex:1;min-width:0;overflow-wrap:anywhere}
.dcsa-state{display:flex;flex-direction:column;align-items:center;gap:9px;padding:46px 18px;text-align:center;color:var(--dsw-alias-label-secondary,#bbb)}
.dcsa-state-title{font-size:14px;font-weight:600;color:var(--dsw-alias-label-primary,#ededed)}
.dcsa-state-text{font-size:12px;color:var(--dsw-alias-label-tertiary,#999);overflow-wrap:anywhere;max-width:460px}
.dcsa-empty{margin-top:10px;padding:38px 22px;text-align:center;border:1px dashed var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:14px}
.dcsa-empty-art{display:flex;justify-content:center;align-items:center;gap:14px;margin-bottom:14px}
.dcsa-empty-title{font-size:15px;font-weight:600}
.dcsa-empty-text{margin:6px auto 0;max-width:390px;color:var(--dsw-alias-label-tertiary,#999);font-size:12px;line-height:1.55}
.dcsa-empty-hint{padding:10px 12px;border:1px solid var(--dsw-alias-border-l1,rgba(140,140,140,.22));border-radius:10px;background:var(--dsw-alias-bg-layer-1,#202020);color:var(--dsw-alias-label-tertiary,#999);font-size:12px;line-height:1.55}
.dcsa-cat{border-top:1px solid var(--dsw-alias-border-l1,rgba(140,140,140,.22));padding-top:5px}
.dcsa-cat-head{display:flex;align-items:center;gap:4px;min-height:30px}
.dcsa-cat-toggle{display:flex;align-items:center;gap:5px;flex:1;min-width:0;border:0;background:transparent;color:inherit;padding:4px 2px;font:inherit;text-align:left;cursor:pointer;border-radius:6px}
.dcsa-cat-toggle:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.dcsa-caret{display:inline-block;flex:0 0 14px;width:14px;text-align:center;color:var(--dsw-alias-label-tertiary,#999);font-size:11px;line-height:1}
.dcsa-cat-glyph{display:inline-flex;align-items:center;justify-content:center;flex:0 0 15px;width:15px;height:16px}
.dcsa-cat-name{font-size:12.5px;font-weight:600;letter-spacing:.1px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dcsa-cat-count{flex:0 0 auto;font-size:10.5px;font-weight:500;color:var(--dsw-alias-label-tertiary,#999);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12));padding:0 5px;line-height:17px;border-radius:999px}
.dcsa-cat-actions{display:flex;align-items:center;gap:1px;opacity:.72}
.dcsa-cat:hover .dcsa-cat-actions,.dcsa-cat:focus-within .dcsa-cat-actions{opacity:1}
@media (hover:none){.dcsa-cat-actions{opacity:1}}
.dcsa-text-btn{border:0;background:transparent;color:var(--dsw-alias-label-tertiary,#999);padding:3px 5px;border-radius:5px;font:inherit;font-size:11px;line-height:1.2;cursor:pointer}
.dcsa-text-btn:hover{color:var(--dsw-alias-label-primary,#ededed);background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.dcsa-text-btn.danger:hover{color:var(--dsw-alias-state-error-primary,#e05252)}
.dcsa-cat-edit{padding:0 3px 5px}
.dcsa-confirm{padding:6px 10px 9px 20px;font-size:12px;color:var(--dsw-alias-label-secondary,#bbb)}
.dcsa-confirm p{margin:0 0 7px}
.dcsa-confirm-actions{display:flex;gap:6px}
.dcsa-cat-body{display:flex;flex-direction:column;gap:1px;padding-bottom:4px}
.dcsa-cat-empty{color:var(--dsw-alias-label-tertiary,#999);font-size:11.5px;padding:4px 10px 10px 26px}
.dcsa-star-row{display:flex;align-items:stretch;gap:2px;border-radius:9px}
.dcsa-star-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.dcsa-star-row-current{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.16));box-shadow:inset 2px 0 0 var(--dsw-alias-state-business-primary,#4c8dff)}
.dcsa-star-row-current:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.16))}
.dcsa-star-row-current .dcsa-star-title{font-weight:600}
.dcsa-ws-group{display:flex;flex-direction:column;gap:1px}
.dcsa-ws-count{flex:0 0 auto;font-size:10.5px;font-weight:500;color:var(--dsw-alias-label-tertiary,#999);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12));padding:0 5px;line-height:17px;border-radius:999px}
.dcsa-ws-caret-btn{flex:0 0 22px;width:22px;align-self:stretch;display:inline-flex;align-items:center;justify-content:center;margin:0;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,#999);font:inherit;font-size:11px;line-height:1;cursor:pointer}
.dcsa-ws-caret-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14));color:var(--dsw-alias-label-primary,#ededed)}
.dcsa-ws-caret{display:inline-block;font-size:11px;line-height:1}
.dcsa-ws-parent .dcsa-star-main{padding-left:4px;cursor:default}
.dcsa-ws-children{display:flex;flex-direction:column;gap:1px;margin-left:20px;padding-left:6px;border-left:1px solid var(--dsw-alias-border-l1,rgba(140,140,140,.22))}
.dcsa-ws-children .dcsa-star-main{padding-left:4px}
.dcsa-star-main{display:flex;align-items:center;gap:9px;flex:1;min-width:0;border:0;background:transparent;color:inherit;padding:6px 4px 6px 10px;text-align:left;font:inherit;cursor:pointer;border-radius:9px}
.dcsa-star-main:disabled{cursor:default;opacity:.62}
.dcsa-star-glyph{flex:0 0 22px;width:22px;height:22px;display:flex;align-items:center;justify-content:center}
.dcsa-star-text{display:flex;flex-direction:column;min-width:0;flex:1;gap:1px}
.dcsa-star-title{font-size:12.5px;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary,#ededed)}
.dcsa-star-sub{font-size:10.5px;line-height:1.3;color:var(--dsw-alias-label-tertiary,#999);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dcsa-star-sub-warn{color:var(--dsw-alias-state-warn-primary,#d99626);overflow:visible;white-space:normal;text-overflow:clip}
.dcsa-badge{flex:0 0 auto;font-size:10px;line-height:16px;padding:0 5px;border:1px solid var(--dsw-alias-border-l1,rgba(140,140,140,.22));border-radius:999px;color:var(--dsw-alias-label-tertiary,#999);background:var(--dsw-alias-bg-layer-1,#202020)}
.dcsa-kind-leading{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:15px;height:18px;color:var(--dsw-alias-label-tertiary,#999)}
.dcsa-kind-icon{display:block;flex:0 0 auto;opacity:.86}
.dcsa-badge-current{color:var(--dsw-alias-state-business-primary,#4c8dff);border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary,#4c8dff) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-business-primary,#4c8dff) 12%,transparent)}
.dcsa-edit-star{flex:0 0 auto;border:0;background:transparent;color:var(--dsw-alias-label-tertiary,#999);padding:0 8px;font:inherit;font-size:11px;border-radius:7px;cursor:pointer}
.dcsa-star-row:hover .dcsa-edit-star,.dcsa-edit-star:focus-visible{color:var(--dsw-alias-label-primary,#ededed)}
.dcsa-footer{display:flex;justify-content:flex-end;align-items:center;gap:6px;padding-top:4px;color:var(--dsw-alias-label-tertiary,#999);font-size:10.5px}
.dcsa-dot{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-success-primary,#54b85a);display:inline-block}
.dcsa-dot-error{background:var(--dsw-alias-state-error-primary,#e05252)}
.dcsa-overlay{position:fixed;inset:0;z-index:10000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(0,0,0,.5)}
.dcsa-dialog{display:flex;flex-direction:column;gap:12px;width:min(440px,calc(100vw - 32px));max-height:min(90vh,760px);overflow:auto;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:14px;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#222));color:var(--dsw-alias-label-primary,#ededed);padding:16px;box-shadow:0 18px 55px rgba(0,0,0,.4);font-size:12.5px;line-height:1.45;outline:none}
.dcsa-rename-dialog{width:min(380px,calc(100vw - 32px))}
.dcsa-star-menu{position:fixed;z-index:9999;min-width:178px;padding:5px;display:flex;flex-direction:column;gap:1px;box-sizing:border-box;border:1px solid var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:10px;background:var(--dsw-alias-bg-overlay,var(--dsw-alias-bg-layer-1,#222));box-shadow:0 12px 32px rgba(0,0,0,.35);font-size:12.5px;line-height:1.35}
.dcsa-star-menu-item{width:100%;display:flex;align-items:center;gap:8px;padding:7px 9px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary,#ededed);font:inherit;text-align:left;white-space:nowrap;cursor:pointer}
.dcsa-star-menu-item:hover,.dcsa-star-menu-item:focus-visible{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14))}
.dcsa-star-menu-item.danger{color:var(--dsw-alias-state-error-primary,#e05252)}
.dcsa-star-menu-sep{height:1px;margin:4px 3px;background:var(--dsw-alias-border-l1,rgba(140,140,140,.22))}
.dcsa-dialog-head{display:flex;align-items:flex-start;gap:10px}
.dcsa-dialog-mark{flex:0 0 44px;width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--dsw-alias-label-primary,#ededed) 8%,transparent)}
.dcsa-dialog-title{margin:0;font-size:16px;font-weight:650;line-height:1.3}
.dcsa-dialog-target{margin:2px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary,#bbb);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.dcsa-dialog-kind{margin:4px 0 0;font-size:10.5px;color:var(--dsw-alias-label-tertiary,#999);text-transform:uppercase;letter-spacing:.45px}
.dcsa-field{display:flex;flex-direction:column;gap:5px;margin:0;min-width:0}
.dcsa-field-label{font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary,#bbb)}
.dcsa-field-row{display:flex;gap:6px;align-items:center}
.dcsa-field-row .dcsa-select{flex:1;min-width:0}
.dcsa-new-cat-inline{display:flex;flex-direction:column;gap:6px}
.dcsa-shape-grid{display:flex;flex-wrap:wrap;gap:6px}
.dcsa-shape-btn{width:36px;height:36px;padding:0;display:flex;align-items:center;justify-content:center;border:1px solid var(--dsw-alias-border-l1,rgba(140,140,140,.22));border-radius:8px;background:var(--dsw-alias-bg-layer-1,#202020);color:var(--dsw-alias-label-secondary,#bbb);cursor:pointer;box-sizing:border-box}
.dcsa-shape-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12))}
.dcsa-shape-btn[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary,#4c8dff);background:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.12))}
.dcsa-colors{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.dcsa-color-btn{width:28px;height:28px;padding:2px;border:2px solid transparent;border-radius:50%;background:transparent;display:flex;align-items:center;justify-content:center;cursor:pointer;box-sizing:border-box}
.dcsa-color-btn[aria-pressed="true"]{border-color:var(--dsw-alias-label-primary,#ededed)}
.dcsa-color-dot{width:20px;height:20px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:12px;line-height:1;text-shadow:0 0 3px rgba(0,0,0,.65)}
.dcsa-custom-color{display:inline-flex;align-items:center;gap:5px;margin-left:3px;color:var(--dsw-alias-label-tertiary,#999);font-size:10.5px;cursor:pointer}
.dcsa-custom-color input{width:24px;height:24px;padding:0;border:1px solid var(--dsw-alias-border-l2,rgba(140,140,140,.38));border-radius:50%;background:transparent;cursor:pointer;box-sizing:border-box}
.dcsa-dialog-actions{display:flex;align-items:center;gap:7px;padding-top:3px}
.dcsa-dialog-spacer{flex:1}
.dcsa-row-marker{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:16px;height:16px;margin-inline-start:1px;vertical-align:middle;pointer-events:none}
.dcsa-workspace-marker{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:16px;height:16px;box-sizing:border-box;pointer-events:none}
.dcsa-row-action{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,#999);cursor:pointer;flex:0 0 auto;box-sizing:border-box}
.dcsa-row-action:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.14));color:var(--dsw-alias-label-primary,#ededed)}
.dcsa-overlay *{box-sizing:border-box}
`
    //#endregion

    //#region category fields
    /** Shape and color are owned by a category, never by one star. */
    function AppearanceFields(props) {
      const t = translator(props)
      const { shape, color } = props
      return h(React.Fragment, null,
        h('div', { className: 'dcsa-field', role: 'group', 'aria-label': t('editor.shape') },
          h('span', { className: 'dcsa-field-label' }, t('editor.shape')),
          h('div', { className: 'dcsa-shape-grid' },
            SHAPES.map((item) => h('button', {
              key: item.id,
              type: 'button',
              className: 'dcsa-shape-btn',
              'aria-label': t(item.labelKey),
              'aria-pressed': shape === item.id ? 'true' : 'false',
              title: t(item.labelKey),
              onClick: () => props.onShape(item.id),
            }, h(ShapeIcon, { shape: item.id, color: shape === item.id ? color : 'currentColor', size: 19 }))),
          ),
        ),
        h('div', { className: 'dcsa-field', role: 'group', 'aria-label': t('editor.color') },
          h('span', { className: 'dcsa-field-label' }, t('editor.color')),
          h('div', { className: 'dcsa-colors' },
            COLORS.map((item) => {
              const selected = item.hex.toLowerCase() === color.toLowerCase()
              return h('button', {
                key: item.id,
                type: 'button',
                className: 'dcsa-color-btn',
                'aria-label': t(item.labelKey),
                'aria-pressed': selected ? 'true' : 'false',
                title: t(item.labelKey) + ' · ' + item.hex,
                onClick: () => props.onColor(item.hex),
              }, h('span', {
                className: 'dcsa-color-dot',
                style: { background: item.hex },
              }, selected ? '✓' : ''))
            }),
            h('label', { className: 'dcsa-custom-color', title: t('editor.customColor') },
              h('input', {
                type: 'color',
                value: color,
                'aria-label': t('editor.customColor'),
                onChange: (event) => props.onColor(event.target.value),
              }),
              h('span', null, t('editor.customColor')),
            ),
          ),
        ),
      )
    }

    function CategoryForm(props) {
      const t = translator(props)
      const [value, setValue] = useState(typeof props.initialName === 'string' ? props.initialName : '')
      const [shape, setShape] = useState(SHAPE_IDS.has(props.initialShape) ? props.initialShape : DEFAULT_SHAPE)
      const [color, setColor] = useState(normalizeColor(props.initialColor))
      const [error, setError] = useState('')
      const inputRef = useRef(null)

      useEffect(() => {
        const node = inputRef.current
        if (node === null) return
        node.focus()
        if (props.selectInitial === true) {
          try {
            node.select()
          } catch {
            // Selection is an enhancement only.
          }
        }
      }, [])

      const submit = (event) => {
        event.preventDefault()
        const result = props.onSubmit({ name: value, shape, color })
        if (result !== undefined && result !== null && result.ok === false) {
          setError(t('category.error.' + result.reason))
          return
        }
        setError('')
      }

      return h('form', {
        className: 'dcsa-name-form dcsa-category-form',
        onSubmit: submit,
        onKeyDown: (event) => {
          if (event.key === 'Escape' && typeof props.onCancel === 'function') {
            event.preventDefault()
            event.stopPropagation()
            props.onCancel()
          }
        },
      },
        h('div', { className: 'dcsa-cat-form-row' },
          h('input', {
            ref: inputRef,
            className: 'dcsa-input',
            type: 'text',
            value,
            maxLength: 40,
            placeholder: t('category.namePlaceholder'),
            'aria-label': t('category.namePlaceholder'),
            onChange: (event) => {
              setValue(event.target.value)
              if (error !== '') setError('')
            },
          }),
          h('button', { type: 'submit', className: 'dcsa-btn dcsa-btn-primary' }, props.submitLabel || t('common.save')),
          h('button', { type: 'button', className: 'dcsa-btn', onClick: props.onCancel }, t('common.cancel')),
        ),
        h(AppearanceFields, {
          t: props.t,
          shape,
          color,
          onShape: setShape,
          onColor: setColor,
        }),
        error !== '' ? h('div', { className: 'dcsa-form-error', role: 'alert' }, error) : null,
      )
    }
    //#endregion

    //#region Content_Star panel
    function MyStarPanel(props) {
      const t = translator(props)
      const app = useAppSnapshot()
      const sessions = props.useSessions((value) => value)
      const workspaces = props.useWorkspaces((value) => value)
      let currentSessionId = currentSidebarSessionId(sessions)
      if (currentSessionId === null && props.sessionId !== undefined && props.sessionId !== null) {
        currentSessionId = String(props.sessionId)
      }
      const [newCategoryOpen, setNewCategoryOpen] = useState(false)
      const [collapsed, setCollapsed] = useState(readCollapsed)
      const [collapsedWorkspaces, setCollapsedWorkspaces] = useState(readCollapsedWorkspaces)
      const [renamingId, setRenamingId] = useState(null)
      const [deletingId, setDeletingId] = useState(null)
      const [notice, setNotice] = useState('')
      const [starMenu, setStarMenu] = useState(null)
      const hiddenCategories = React.useSyncExternalStore(
        subscribeHiddenCategories,
        getHiddenCategoriesSnapshot,
        getHiddenCategoriesSnapshot,
      )
      const [filterOpen, setFilterOpen] = useState(false)

      useEffect(() => {
        if (starMenu === null) return
        const closeOnPointer = (event) => {
          const target = event.target
          if (target !== null && typeof target.closest === 'function' && target.closest('.dcsa-star-menu') !== null) return
          setStarMenu(null)
        }
        const closeOnKey = (event) => {
          if (event.key === 'Escape') setStarMenu(null)
        }
        window.addEventListener('pointerdown', closeOnPointer, true)
        window.addEventListener('keydown', closeOnKey, true)
        return () => {
          window.removeEventListener('pointerdown', closeOnPointer, true)
          window.removeEventListener('keydown', closeOnKey, true)
        }
      }, [starMenu])

      useEffect(() => {
        if (!filterOpen) return
        const closeOnPointer = (event) => {
          const target = event.target
          if (target !== null && typeof target.closest === 'function' && target.closest('.dcsa-filter-wrap') !== null) return
          setFilterOpen(false)
        }
        const closeOnKey = (event) => {
          if (event.key === 'Escape') setFilterOpen(false)
        }
        window.addEventListener('pointerdown', closeOnPointer, true)
        window.addEventListener('keydown', closeOnKey, true)
        return () => {
          window.removeEventListener('pointerdown', closeOnPointer, true)
          window.removeEventListener('keydown', closeOnKey, true)
        }
      }, [filterOpen])

      const data = app.data
      const currentWorkspaceId = owningWorkspaceIdFromItems(
        workspaces && Array.isArray(workspaces.items) ? workspaces.items : [],
        currentSessionId,
      )
      const currentSessionStarred = currentSessionId !== null
        && data.stars.some((star) => star.type === 'session' && String(star.targetId) === currentSessionId)
      const groups = useMemo(() => {
        const list = data.categories
          .slice()
          .sort(compareCategoryNames)
          .map((category) => ({
            key: category.id,
            id: category.id,
            name: category.name,
            ...appearanceOfCategory(category),
            stars: data.stars.filter((star) => star.categoryId === category.id),
          }))
        const uncategorized = data.stars.filter((star) => (
          star.categoryId === null || !data.categories.some((category) => category.id === star.categoryId)
        ))
        if (uncategorized.length > 0) {
          list.push({
            key: '__uncategorized__',
            id: null,
            name: t('category.uncategorized'),
            ...appearanceOfCategory(null),
            stars: uncategorized,
          })
        }
        return list
      }, [data, t])
      const visibleGroups = useMemo(
        () => groups.filter((group) => !hiddenCategories.has(group.key)),
        [groups, hiddenCategories],
      )
      const visibleStarCount = useMemo(
        () => visibleGroups.reduce((count, group) => count + group.stars.length, 0),
        [visibleGroups],
      )
      const isFilterActive = visibleGroups.length !== groups.length

      const compareStarOrder = useCallback((left, right) => {
        const leftTitle = describeStar(left, sessions, workspaces).title
        const rightTitle = describeStar(right, sessions, workspaces).title
        const compared = CATEGORY_NAME_COLLATOR === null
          ? leftTitle.localeCompare(rightTitle)
          : CATEGORY_NAME_COLLATOR.compare(leftTitle, rightTitle)
        if (compared !== 0) return compared
        return left.id < right.id ? -1 : left.id > right.id ? 1 : 0
      }, [sessions, workspaces])

      // A workspace star that has starred sessions of its own category owns them as
      // children: they are drawn under the workspace, not beside it. Workspace stars
      // without starred sessions keep their old behaviour (the row opens the workspace).
      const workspaceHierarchy = useMemo(() => {
        const childrenByStarId = new Map()
        const nestedStarIds = new Set()
        const items = workspaces && Array.isArray(workspaces.items) ? workspaces.items : []
        for (const star of data.stars) {
          if (star.type !== 'workspace') continue
          const workspace = items.find((entry) => String(entry.workspaceId) === String(star.targetId))
          if (workspace === undefined || !Array.isArray(workspace.sessionIds)) continue
          const memberIds = new Set(workspace.sessionIds.map((id) => String(id)))
          const children = data.stars.filter((candidate) => (
            candidate.type === 'session'
            && candidate.categoryId === star.categoryId
            && memberIds.has(String(candidate.targetId))
          ))
          if (children.length === 0) continue
          children.sort(compareStarOrder)
          childrenByStarId.set(star.id, children)
          for (const child of children) nestedStarIds.add(child.id)
        }
        return { childrenByStarId, nestedStarIds }
      }, [data, sessions, workspaces, compareStarOrder])

      const toggleGroup = useCallback((key) => {
        setCollapsed((previous) => {
          const next = addToSet(previous, key)
          writeCollapsed(next)
          return next
        })
      }, [])

      const toggleWorkspaceGroup = useCallback((starId) => {
        setCollapsedWorkspaces((previous) => {
          const next = addToSet(previous, starId)
          writeCollapsedWorkspaces(next)
          return next
        })
      }, [])

      const handleOpenStar = useCallback((star, info) => {
        if (info.disabled) return
        setNotice('')
        try {
          if (info.kind === 'workspace') {
            Promise.resolve(openWorkspaceStar(star.targetId, sessions, workspaces)).catch((error) => {
              console.error('[dsh-content-star-ad] could not open the workspace star', error)
              setNotice(t('status.openError'))
            })
            return
          }
          if (!jumpToSession(star.targetId)) setNotice(t('status.openError'))
        } catch (error) {
          console.error('[dsh-content-star-ad] could not open the star', error)
          setNotice(t('status.openError'))
        }
      }, [sessions, workspaces, t])

      const renderKindIcon = (kind) => h('span', {
        className: 'dcsa-kind-leading',
        'aria-hidden': 'true',
      }, kind === 'workspace'
        ? h(WorkspaceKindIcon, { size: 14 })
        : h(SessionKindIcon, { size: 14 }))

      const renderKindBadge = (kind) => h('span', { className: 'dcsa-badge dcsa-kind-text' },
        t(kind === 'workspace' ? 'row.kind.workspace' : 'row.kind.session'),
      )

      const renderStarRow = (star) => {
        const info = describeStar(star, sessions, workspaces)
        const appearance = appearanceOfStar(data, star)
        const isCurrentSession = star.type === 'session' && currentSessionId !== null
          && String(star.targetId) === currentSessionId
        // A workspace is not a selectable sidebar row: selecting any of its
        // sessions makes it the active workspace. Highlight its workspace star
        // only as a fallback when the exact current session is not starred, so
        // the list never shows two "Current" rows for the same conversation.
        const isCurrentWorkspace = star.type === 'workspace' && !currentSessionStarred
          && currentWorkspaceId !== null && String(star.targetId) === currentWorkspaceId
        const isCurrent = isCurrentSession || isCurrentWorkspace
        const disabledHint = info.disabled ? t(info.archived ? 'row.archivedHint' : 'row.missingHint') : ''
        const subtitle = info.disabled ? disabledHint : info.subtitle
        return h('div', {
          key: star.id,
          className: 'dcsa-star-row' + (isCurrent ? ' dcsa-star-row-current' : ''),
          'data-my-star-id': star.id,
          onContextMenu: (event) => {
            event.preventDefault()
            event.stopPropagation()
            setStarMenu({
              id: star.id,
              kind: info.kind,
              targetId: star.targetId,
              title: info.title,
              exists: info.exists,
              x: event.clientX,
              y: event.clientY,
            })
          },
        },
          h('button', {
            type: 'button',
            className: 'dcsa-star-main',
            disabled: info.disabled,
            'aria-current': isCurrent ? 'true' : undefined,
            title: info.disabled ? disabledHint : info.title,
            'aria-label': info.disabled
              ? disabledHint
              : t(info.kind === 'workspace' ? 'row.openWorkspace' : 'row.openSession', { title: info.title }),
            onClick: () => handleOpenStar(star, info),
          },
            h('span', { className: 'dcsa-star-glyph' }, h(ShapeIcon, { shape: appearance.shape, color: appearance.color, size: 17 })),
            renderKindIcon(info.kind),
            h('span', { className: 'dcsa-star-text' },
              h('span', { className: 'dcsa-star-title' }, info.title),
              subtitle !== ''
                ? h('span', { className: 'dcsa-star-sub' + (info.disabled ? ' dcsa-star-sub-warn' : '') }, subtitle)
                : null,
            ),
            isCurrent ? h('span', { className: 'dcsa-badge dcsa-badge-current' }, t('row.current')) : null,
            renderKindBadge(info.kind),
            info.archived ? h('span', { className: 'dcsa-badge' }, t('row.archived')) : null,
            !info.exists ? h('span', { className: 'dcsa-badge' }, t('row.missing')) : null,
          ),
          h('button', {
            type: 'button',
            className: 'dcsa-edit-star',
            'aria-label': t('row.editAria', { title: info.title }),
            title: t('row.editAria', { title: info.title }),
            onClick: () => openStarEditor({ type: star.type, targetId: star.targetId, title: info.title }),
          }, t('row.edit')),
        )
      }

      // A workspace with starred sessions is a collapsible parent. Its dedicated
      // caret owns both expanding and collapsing; the rest of the row is an inert
      // label and does not open the workspace or toggle the children.
      const renderWorkspaceGroup = (star, children) => {
        const info = describeStar(star, sessions, workspaces)
        const appearance = appearanceOfStar(data, star)
        const isCurrent = star.type === 'workspace' && !currentSessionStarred
          && currentWorkspaceId !== null && String(star.targetId) === currentWorkspaceId
        const closed = collapsedWorkspaces.has(star.id)
        const subtitle = info.disabled
          ? t(info.archived ? 'row.archivedHint' : 'row.missingHint')
          : info.subtitle
        return h('div', { key: star.id, className: 'dcsa-ws-group' },
          h('div', {
            className: 'dcsa-star-row dcsa-ws-parent' + (isCurrent ? ' dcsa-star-row-current' : ''),
            'data-my-star-id': star.id,
            onContextMenu: (event) => {
              event.preventDefault()
              event.stopPropagation()
              setStarMenu({
                id: star.id,
                kind: info.kind,
                targetId: star.targetId,
                title: info.title,
                exists: info.exists,
                x: event.clientX,
                y: event.clientY,
              })
            },
            },
            h('button', {
              type: 'button',
              className: 'dcsa-ws-caret-btn',
              'aria-expanded': closed ? 'false' : 'true',
              'aria-controls': 'dcsa-ws-children-' + star.id,
              title: t('row.workspaceToggle', { title: info.title, count: children.length }),
              'aria-label': closed
                ? t('row.workspaceToggleOff', { title: info.title })
                : t('row.workspaceToggleOn', { title: info.title }),
              onClick: (event) => {
                event.stopPropagation()
                toggleWorkspaceGroup(star.id)
              },
            }, h('span', { className: 'dcsa-ws-caret', 'aria-hidden': 'true' }, closed ? '▸' : '▾')),
            h('div', {
              className: 'dcsa-star-main dcsa-ws-parent-label',
              title: info.disabled ? subtitle : info.title,
            },
              h('span', { className: 'dcsa-star-glyph' }, h(ShapeIcon, { shape: appearance.shape, color: appearance.color, size: 17 })),
              renderKindIcon('workspace'),
              h('span', { className: 'dcsa-star-text' },
                h('span', { className: 'dcsa-star-title' }, info.title),
                subtitle !== ''
                  ? h('span', { className: 'dcsa-star-sub' + (info.disabled ? ' dcsa-star-sub-warn' : '') }, subtitle)
                  : null,
              ),
              isCurrent ? h('span', { className: 'dcsa-badge dcsa-badge-current' }, t('row.current')) : null,
              renderKindBadge('workspace'),
              info.archived ? h('span', { className: 'dcsa-badge' }, t('row.archived')) : null,
              !info.exists ? h('span', { className: 'dcsa-badge' }, t('row.missing')) : null,
              h('span', { className: 'dcsa-ws-count' }, String(children.length)),
            ),
            h('button', {
              type: 'button',
              className: 'dcsa-edit-star',
              'aria-label': t('row.editAria', { title: info.title }),
              title: t('row.editAria', { title: info.title }),
              onClick: () => openStarEditor({ type: star.type, targetId: star.targetId, title: info.title }),
            }, t('row.edit')),
          ),
          closed ? null : h('div', {
            className: 'dcsa-ws-children',
            id: 'dcsa-ws-children-' + star.id,
            role: 'group',
          }, children.map(renderStarRow)),
        )
      }

      const renderCategory = (group) => {
        const key = group.key
        const closed = collapsed.has(key)
        const isRenaming = renamingId === group.key
        const isDeleting = deletingId === group.id && group.id !== null
        const topLevelStars = group.stars
          .filter((star) => !workspaceHierarchy.nestedStarIds.has(star.id))
          .sort(compareStarOrder)
        return h('section', { key, className: 'dcsa-cat' },
          h('div', { className: 'dcsa-cat-head' },
            h('button', {
              type: 'button',
              className: 'dcsa-cat-toggle',
              'aria-expanded': closed ? 'false' : 'true',
              onClick: () => toggleGroup(key),
            },
              h('span', { className: 'dcsa-caret', 'aria-hidden': 'true' }, closed ? '▸' : '▾'),
              h('span', { className: 'dcsa-cat-glyph', 'aria-hidden': 'true' },
                h(ShapeIcon, { shape: group.shape, color: group.color, size: 12 }),
              ),
              h('span', { className: 'dcsa-cat-name' }, group.name),
              h('span', { className: 'dcsa-cat-count' }, String(group.stars.length)),
            ),
            !isRenaming ? h('div', { className: 'dcsa-cat-actions' },
              h('button', {
                type: 'button',
                className: 'dcsa-text-btn',
                'aria-label': t('category.editAria', { name: group.name }),
                onClick: () => {
                  setRenamingId(group.key)
                  setDeletingId(null)
                },
              }, t('category.edit')),
              group.id !== null ? h('button', {
                type: 'button',
                className: 'dcsa-text-btn danger',
                'aria-label': t('category.deleteAria', { name: group.name }),
                onClick: () => {
                  setDeletingId(group.id)
                  setRenamingId(null)
                },
              }, t('common.delete')) : null,
            ) : null,
          ),
          isRenaming ? h('div', { className: 'dcsa-cat-edit' },
            h(CategoryForm, {
              t: props.t,
              initialName: group.id === null ? t('category.uncategorized') : group.name,
              initialShape: group.shape,
              initialColor: group.color,
              selectInitial: true,
              submitLabel: t('common.save'),
              onSubmit: (value) => {
                const result = group.id === null
                  ? materializeUncategorized(value.name, value.shape, value.color)
                  : updateCategory(group.id, value.name, value.shape, value.color)
                if (result.ok) setRenamingId(null)
                return result
              },
              onCancel: () => setRenamingId(null),
            }),
          ) : null,
          isDeleting ? h('div', { className: 'dcsa-confirm' },
            h('p', {}, t('category.deleteQuestion', { name: group.name })),
            h('div', { className: 'dcsa-confirm-actions' },
              h('button', {
                type: 'button',
                className: 'dcsa-btn dcsa-btn-danger',
                onClick: () => {
                  deleteCategory(group.id)
                  setDeletingId(null)
                },
              }, t('common.delete')),
              h('button', {
                type: 'button',
                className: 'dcsa-btn',
                onClick: () => setDeletingId(null),
              }, t('common.cancel')),
            ),
          ) : null,
          closed ? null : h('div', { className: 'dcsa-cat-body' },
            group.stars.length === 0
              ? h('div', { className: 'dcsa-cat-empty' }, t('category.empty'))
              : topLevelStars.map((star) => {
                const children = workspaceHierarchy.childrenByStarId.get(star.id)
                if (children !== undefined) return renderWorkspaceGroup(star, children)
                return renderStarRow(star)
              }),
          ),
        )
      }

      const renderStarMenu = () => {
        if (starMenu === null) return null
        const menu = starMenu
        const viewportWidth = typeof window === 'undefined' ? 1024 : window.innerWidth
        const viewportHeight = typeof window === 'undefined' ? 768 : window.innerHeight
        return h('div', {
          className: 'dcsa-star-menu',
          role: 'menu',
          'aria-label': t('menu.starMenu'),
          style: {
            left: Math.max(8, Math.min(menu.x, viewportWidth - 200)),
            top: Math.max(8, Math.min(menu.y, viewportHeight - 150)),
          },
          onContextMenu: (event) => event.preventDefault(),
        },
          menu.exists ? h('button', {
            type: 'button',
            role: 'menuitem',
            className: 'dcsa-star-menu-item',
            autoFocus: true,
            onClick: () => {
              setStarMenu(null)
              openRenameDialog({ type: menu.kind, targetId: menu.targetId, currentTitle: menu.title })
            },
          }, t(menu.kind === 'workspace' ? 'menu.renameWorkspace' : 'menu.renameSession')) : null,
          h('button', {
            type: 'button',
            role: 'menuitem',
            className: 'dcsa-star-menu-item',
            onClick: () => {
              setStarMenu(null)
              openStarEditor({ type: menu.kind, targetId: menu.targetId, title: menu.title })
            },
          }, t('row.edit')),
          h('div', { className: 'dcsa-star-menu-sep', 'aria-hidden': 'true' }),
          h('button', {
            type: 'button',
            role: 'menuitem',
            className: 'dcsa-star-menu-item danger',
            onClick: () => {
              setStarMenu(null)
              removeStar(menu.id)
            },
          }, t('editor.remove')),
        )
      }

      const renderFilter = () => h('div', { className: 'dcsa-filter-wrap' },
        h('button', {
          type: 'button',
          className: 'dcsa-btn dcsa-filter-btn',
          'aria-expanded': filterOpen ? 'true' : 'false',
          'aria-haspopup': 'dialog',
          'aria-controls': 'dcsa-filter-popover',
          title: t('filter.title'),
          onClick: () => setFilterOpen((value) => !value),
        }, t('filter.button')),
        filterOpen ? h('div', {
          id: 'dcsa-filter-popover',
          className: 'dcsa-filter-popover',
          role: 'dialog',
          'aria-label': t('filter.title'),
        },
          h('div', null,
            h('p', { className: 'dcsa-filter-title' }, t('filter.title')),
            h('p', { className: 'dcsa-filter-desc' }, t('filter.description')),
          ),
          h('div', { className: 'dcsa-filter-actions' },
            h('button', {
              type: 'button',
              className: 'dcsa-btn',
              onClick: () => updateHiddenCategories(new Set()),
            }, t('filter.selectAll')),
            h('button', {
              type: 'button',
              className: 'dcsa-btn',
              onClick: () => updateHiddenCategories(new Set(groups.map((group) => group.key))),
            }, t('filter.selectNone')),
          ),
          groups.length === 0
            ? h('div', { className: 'dcsa-filter-empty' }, t('filter.noCategories'))
            : h('div', { className: 'dcsa-filter-list' },
              groups.map((group) => h('label', {
                key: group.key,
                className: 'dcsa-filter-option',
              },
                h('input', {
                  type: 'checkbox',
                  checked: !hiddenCategories.has(group.key),
                  onChange: () => updateHiddenCategories((previous) => {
                    const next = new Set(previous)
                    if (next.has(group.key)) next.delete(group.key)
                    else next.add(group.key)
                    return next
                  }),
                }),
                h('span', { className: 'dcsa-filter-glyph', 'aria-hidden': 'true' },
                  h(ShapeIcon, { shape: group.shape, color: group.color, size: 13 }),
                ),
                h('span', { className: 'dcsa-filter-name' }, group.name),
                h('span', { className: 'dcsa-filter-count' }, String(group.stars.length)),
              )),
            ),
        ) : null,
      )

      let content
      if (app.phase === 'initial' || app.phase === 'loading') {
        content = h('div', { className: 'dcsa-state', role: 'status' },
          h('div', { className: 'dcsa-state-title' }, t('status.loading')),
        )
      } else if (app.phase === 'error') {
        content = h('div', { className: 'dcsa-state' },
          h('div', { className: 'dcsa-state-title' }, t('status.loadError')),
          h('div', { className: 'dcsa-state-text' }, app.loadError || ''),
          h('button', { type: 'button', className: 'dcsa-btn', onClick: () => { void loadFromHost() } }, t('common.retry')),
        )
      } else if (groups.length > 0 && visibleGroups.length === 0) {
        content = h('div', { className: 'dcsa-empty' },
          h('div', { className: 'dcsa-empty-title' }, t('filter.emptyTitle')),
          h('p', { className: 'dcsa-empty-text' }, t('filter.emptyBody')),
          h('button', {
            type: 'button',
            className: 'dcsa-btn',
            style: { marginTop: '10px' },
            onClick: () => setFilterOpen(true),
          }, t('filter.button')),
        )
      } else if (data.stars.length === 0 && data.categories.length === 0) {
        content = h('div', { className: 'dcsa-empty' },
          h('div', { className: 'dcsa-empty-art', 'aria-hidden': 'true' },
            h(ShapeIcon, { shape: 'diamond', color: '#55c2ff', size: 22 }),
            h(ShapeIcon, { shape: 'star', color: '#f6b94d', size: 32 }),
            h(ShapeIcon, { shape: 'circle', color: '#a78bfa', size: 18 }),
          ),
          h('div', { className: 'dcsa-empty-title' }, t('empty.title')),
          h('p', { className: 'dcsa-empty-text' }, t('empty.body')),
        )
      } else {
        content = h(React.Fragment, null,
          data.stars.length === 0
            ? h('div', { className: 'dcsa-empty-hint' }, t('empty.body'))
            : null,
          visibleGroups.map(renderCategory),
        )
      }

      return h('div', { className: 'dcsa-panel' },
        h('div', { className: 'dcsa-panel-inner' },
          h('header', { className: 'dcsa-head' },
            h('div', { className: 'dcsa-head-main' },
              h('span', { className: 'dcsa-logo', 'aria-hidden': 'true' },
                h(ShapeIcon, { shape: 'star', color: '#f6b94d', size: 21 }),
              ),
              h('div', null,
                h('h1', { className: 'dcsa-title' }, 'Content_Star'),
                app.phase === 'ready'
                  ? h('p', { className: 'dcsa-sub' },
                    isFilterActive
                      ? t('panel.countFiltered', { shown: visibleStarCount, total: data.stars.length })
                      : t('panel.count', { count: data.stars.length }),
                  )
                  : null,
              ),
            ),
            app.phase === 'ready' ? h(React.Fragment, null,
              renderFilter(),
              h('button', {
                type: 'button',
                className: 'dcsa-btn',
                'aria-expanded': newCategoryOpen ? 'true' : 'false',
                onClick: () => setNewCategoryOpen((value) => !value),
              }, '+ ' + t('panel.newCategory')),
            ) : null,
          ),
          (app.phase === 'ready' && newCategoryOpen) ? h('div', { className: 'dcsa-new-cat' },
            h(CategoryForm, {
              t: props.t,
              initialShape: DEFAULT_SHAPE,
              initialColor: DEFAULT_COLOR,
              submitLabel: t('common.add'),
              onSubmit: (value) => {
                const result = addCategory(value.name, value.shape, value.color)
                if (result.ok) setNewCategoryOpen(false)
                return result
              },
              onCancel: () => setNewCategoryOpen(false),
            }),
          ) : null,
          app.save === 'error' ? h('div', { className: 'dcsa-banner dcsa-banner-error', role: 'alert' },
            h('span', { className: 'dcsa-banner-text' }, t('status.saveError') + (app.saveError ? ' ' + app.saveError : '')),
            h('button', { type: 'button', className: 'dcsa-btn', onClick: retrySave }, t('common.retry')),
          ) : null,
          notice !== '' ? h('div', { className: 'dcsa-banner', role: 'status' },
            h('span', { className: 'dcsa-banner-text' }, notice),
            h('button', { type: 'button', className: 'dcsa-btn', onClick: () => setNotice('') }, t('common.cancel')),
          ) : null,
          content,
          app.phase === 'ready' ? h('footer', { className: 'dcsa-footer' },
            app.save === 'saving'
              ? null
              : h('span', {
                className: 'dcsa-dot' + (app.save === 'error' ? ' dcsa-dot-error' : ''),
                'aria-hidden': 'true',
              }),
            h('span', null, app.save === 'saving'
              ? t('status.saving')
              : app.save === 'error' ? t('status.notSaved') : t('status.saved')),
            h('span', { 'aria-hidden': 'true' }, '·'),
            h('span', null, 'v' + CLIENT_VERSION),
          ) : null,
        ),
        starMenu !== null ? renderStarMenu() : null,
      )
    }
    //#endregion

    //#region star editor
    function StarEditorDialog(props) {
      const { editor, data, t } = props
      const existing = findStar(data, editor.type, editor.targetId)
      const workspaceId = editor.type === 'workspace' ? editor.targetId : ownerWorkspaceForSession(editor.targetId)
      const workspaceStar = workspaceId === null
        ? null
        : data.stars.find((star) => star.type === 'workspace' && star.targetId === workspaceId) || null
      const workspaceCategoryId = workspaceStar !== null && workspaceStar.categoryId !== null
        && data.categories.some((entry) => entry.id === workspaceStar.categoryId)
        ? workspaceStar.categoryId
        : null
      const ownCategory = existing && existing.categoryId !== null
        ? data.categories.find((entry) => entry.id === existing.categoryId) || null
        : null
      const inheritedCategory = existing === undefined && editor.type === 'session' && workspaceCategoryId !== null
        ? data.categories.find((entry) => entry.id === workspaceCategoryId) || null
        : null
      const initialCategory = ownCategory !== null ? ownCategory : inheritedCategory
      const lockedNewSession = editor.type === 'session' && existing === undefined && workspaceCategoryId !== null
      const groupStars = workspaceId === null ? [] : sessionStarsInWorkspace(data, workspaceId)
      const [categoryId, setCategoryId] = useState(initialCategory ? initialCategory.id : null)
      const [categoryName, setCategoryName] = useState(initialCategory ? initialCategory.name : t('category.uncategorized'))
      const [categoryShape, setCategoryShape] = useState(initialCategory ? initialCategory.shape : DEFAULT_SHAPE)
      const [categoryColor, setCategoryColor] = useState(initialCategory ? initialCategory.color : DEFAULT_COLOR)
      const [newCategoryOpen, setNewCategoryOpen] = useState(false)
      const [categoryError, setCategoryError] = useState('')
      const [unifyWarning, setUnifyWarning] = useState(null)
      const dialogRef = useRef(null)

      useEffect(() => {
        const previous = document.activeElement
        const dialog = dialogRef.current
        if (dialog !== null) {
          try {
            dialog.focus()
          } catch {
            // Focus is best effort.
          }
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            const target = event.target
            if (target !== null && typeof target.closest === 'function' && target.closest('.dcsa-name-form') !== null) {
              return
            }
            event.preventDefault()
            closeStarEditor()
            return
          }
          if (event.key !== 'Tab' || dialogRef.current === null) return
          const focusable = Array.from(dialogRef.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          )).filter((node) => node.getClientRects().length > 0)
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = document.activeElement
          if (active === null || active === dialogRef.current || !dialogRef.current.contains(active)) {
            event.preventDefault()
            if (event.shiftKey) last.focus()
            else first.focus()
            return
          }
          if (event.shiftKey && active === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && active === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous !== null && previous !== undefined && typeof previous.focus === 'function') {
            try {
              if (previous.isConnected !== false) previous.focus()
            } catch {
              // The row that opened the dialog may already be gone.
            }
          }
        }
      }, [])

      const targetTitle = typeof editor.title === 'string' && editor.title !== ''
        ? editor.title
        : t(editor.type === 'workspace' ? 'editor.kind.workspace' : 'editor.kind.session')
      const heading = existing ? t('editor.editTitle') : t('editor.addTitle')
      const appearance = appearanceOfCategory({ shape: categoryShape, color: categoryColor })
      const categoryLabel = (id) => {
        if (id === null || id === undefined) return t('category.uncategorized')
        const entry = data.categories.find((category) => category.id === id)
        return entry ? entry.name : t('category.uncategorized')
      }
      const targetCategoryName = categoryName.trim() || t('category.uncategorized')
      const syncHint = lockedNewSession
        ? t('editor.lockedHint', { name: categoryLabel(workspaceCategoryId) })
        : editor.type === 'session' && workspaceCategoryId !== null && existing && groupStars.length > 0
          ? t('editor.sessionSyncHint', { count: groupStars.length, name: targetCategoryName })
          : editor.type === 'workspace' && workspaceCategoryId !== null && groupStars.length > 0
            ? t('editor.workspaceSyncHint', { count: groupStars.length, name: targetCategoryName })
            : null

      const chooseCategory = (nextId) => {
        if (lockedNewSession && nextId !== workspaceCategoryId) return
        const next = nextId === null ? null : data.categories.find((entry) => entry.id === nextId) || null
        setCategoryId(next ? next.id : null)
        setCategoryName(next ? next.name : t('category.uncategorized'))
        setCategoryShape(next ? next.shape : DEFAULT_SHAPE)
        setCategoryColor(next ? next.color : DEFAULT_COLOR)
        setCategoryError('')
        setUnifyWarning(null)
      }

      const submit = (confirmed = false) => {
        if (confirmed) setUnifyWarning(null)
        if (categoryId !== null) {
          const checked = checkCategoryName(categoryName, categoryId)
          if (!checked.ok) {
            setCategoryError(t('category.error.' + checked.reason))
            return
          }
        }
        if (editor.type === 'workspace' && workspaceCategoryId === null && categoryId !== null && !confirmed) {
          const mismatched = groupStars.some((star) => star.categoryId !== categoryId)
          if (mismatched) {
            const kinds = new Map()
            for (const star of groupStars) {
              const key = star.categoryId === null ? '' : star.categoryId
              if (!kinds.has(key)) kinds.set(key, categoryLabel(star.categoryId))
            }
            setCategoryError('')
            setUnifyWarning({
              count: groupStars.length,
              kinds: kinds.size,
              names: Array.from(kinds.values()).join(', '),
              target: categoryName.trim() || t('category.uncategorized'),
            })
            return
          }
        }
        let targetCategoryId = categoryId
        if (categoryId === null) {
          const untouched = categoryName.trim() === t('category.uncategorized')
            && categoryShape === DEFAULT_SHAPE
            && normalizeColor(categoryColor) === DEFAULT_COLOR
          if (!untouched) {
            const result = materializeUncategorized(categoryName, categoryShape, categoryColor)
            if (result.ok !== true) {
              setCategoryError(t('category.error.' + result.reason))
              return
            }
            targetCategoryId = result.category.id
          }
        } else {
          const result = updateCategory(categoryId, categoryName, categoryShape, categoryColor)
          if (result.ok !== true) {
            setCategoryError(t('category.error.' + result.reason))
            return
          }
        }
        saveStar({ type: editor.type, targetId: editor.targetId, title: editor.title || '' }, { categoryId: targetCategoryId })
        if (targetCategoryId !== null && (editor.type === 'workspace' || workspaceCategoryId !== null)) {
          assignCategoryToWorkspaceGroup(workspaceId, targetCategoryId)
        }
        closeStarEditor()
      }

      const remove = () => {
        if (existing) removeStar(existing.id)
        closeStarEditor()
      }

      return h('div', {
        className: 'dcsa-overlay',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) closeStarEditor()
        },
      },
        h('div', {
          ref: dialogRef,
          className: 'dcsa-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'dcsa-editor-title',
          tabIndex: -1,
        },
          h('div', { className: 'dcsa-dialog-head' },
            h('div', { className: 'dcsa-dialog-mark', 'aria-hidden': 'true' },
              h(ShapeIcon, { shape: appearance.shape, color: appearance.color, size: 27 }),
            ),
            h('div', { style: { minWidth: 0, flex: 1 } },
              h('h2', { id: 'dcsa-editor-title', className: 'dcsa-dialog-title' }, heading),
              h('p', { className: 'dcsa-dialog-target', title: targetTitle }, targetTitle),
              h('p', { className: 'dcsa-dialog-kind' }, t(editor.type === 'workspace' ? 'editor.kind.workspace' : 'editor.kind.session')),
            ),
          ),
          h('div', { className: 'dcsa-field', role: 'group', 'aria-label': t('editor.category') },
            h('span', { className: 'dcsa-field-label' }, t('editor.category')),
            h('div', { className: 'dcsa-field-row' },
              h('select', {
                className: 'dcsa-select',
                'aria-label': t('editor.category'),
                value: categoryId === null ? '' : categoryId,
                onChange: (event) => chooseCategory(event.target.value === '' ? null : event.target.value),
              },
                h('option', { value: '', disabled: lockedNewSession }, t('category.uncategorized')),
                data.categories.map((category) => h('option', {
                  key: category.id,
                  value: category.id,
                  disabled: lockedNewSession && category.id !== workspaceCategoryId,
                }, category.name)),
              ),
              h('button', {
                type: 'button',
                className: 'dcsa-btn',
                'aria-expanded': newCategoryOpen ? 'true' : 'false',
                disabled: lockedNewSession,
                onClick: () => setNewCategoryOpen((value) => !value),
              }, '+ ' + t('editor.newCategory')),
            ),
          ),
          newCategoryOpen ? h('div', { className: 'dcsa-new-cat-inline' },
            h(CategoryForm, {
              t: props.t,
              submitLabel: t('common.add'),
              onSubmit: (value) => {
                const result = addCategory(value.name, value.shape, value.color)
                if (result.ok) {
                  setCategoryId(result.category.id)
                  setCategoryName(result.category.name)
                  setCategoryShape(result.category.shape)
                  setCategoryColor(result.category.color)
                  setCategoryError('')
                  setNewCategoryOpen(false)
                  setUnifyWarning(null)
                  if (typeof requestAnimationFrame === 'function') {
                    requestAnimationFrame(() => {
                      const select = dialogRef.current === null ? null : dialogRef.current.querySelector('select')
                      if (select !== null) select.focus()
                    })
                  }
                }
                return result
              },
              onCancel: () => setNewCategoryOpen(false),
            }),
          ) : null,
          h('label', { className: 'dcsa-field' },
            h('span', { className: 'dcsa-field-label' }, t('editor.categoryName')),
            h('input', {
              className: 'dcsa-input',
              type: 'text',
              value: categoryName,
              maxLength: 40,
              'aria-label': t('editor.categoryName'),
              onChange: (event) => {
                setCategoryName(event.target.value)
                if (categoryError !== '') setCategoryError('')
                if (unifyWarning !== null) setUnifyWarning(null)
              },
            }),
          ),
          h(AppearanceFields, {
            t: props.t,
            shape: categoryShape,
            color: categoryColor,
            onShape: (value) => {
              setCategoryShape(value)
              if (categoryError !== '') setCategoryError('')
              if (unifyWarning !== null) setUnifyWarning(null)
            },
            onColor: (value) => {
              setCategoryColor(value)
              if (categoryError !== '') setCategoryError('')
              if (unifyWarning !== null) setUnifyWarning(null)
            },
          }),
          h('p', { className: 'dcsa-fixed-hint' }, t('editor.fixedHint')),
          syncHint !== null ? h('p', { className: 'dcsa-fixed-hint dcsa-group-sync-hint' }, syncHint) : null,
          categoryError !== '' ? h('div', { className: 'dcsa-form-error', role: 'alert' }, categoryError) : null,
          unifyWarning !== null ? h('div', { className: 'dcsa-unify-warning', role: 'alert' },
            h('p', { className: 'dcsa-unify-title' }, t('editor.unifyWarningTitle')),
            h('p', {
              className: 'dcsa-unify-text',
            }, t('editor.unifyWarning', unifyWarning)),
            h('div', { className: 'dcsa-confirm-actions' },
              h('button', { type: 'button', className: 'dcsa-btn', onClick: () => setUnifyWarning(null) }, t('common.cancel')),
              h('button', { type: 'button', className: 'dcsa-btn dcsa-btn-primary', onClick: () => submit(true) }, t('editor.unifyConfirm')),
            ),
          ) : null,
          h('div', { className: 'dcsa-dialog-actions' },
            existing ? h('button', { type: 'button', className: 'dcsa-btn dcsa-btn-danger', onClick: remove }, t('editor.remove')) : null,
            h('span', { className: 'dcsa-dialog-spacer' }),
            h('button', { type: 'button', className: 'dcsa-btn', onClick: closeStarEditor }, t('common.cancel')),
            h('button', { type: 'button', className: 'dcsa-btn dcsa-btn-primary', onClick: () => submit() }, t('common.save')),
          ),
        ),
      )
    }

    function RenameDialog(props) {
      const { request, t } = props
      const [value, setValue] = useState(typeof request.currentTitle === 'string' ? request.currentTitle : '')
      const [busy, setBusy] = useState(false)
      const [error, setError] = useState('')
      const busyRef = useRef(false)
      const inputRef = useRef(null)
      const dialogRef = useRef(null)

      useEffect(() => {
        const previous = document.activeElement
        const input = inputRef.current
        if (input !== null) {
          try {
            input.focus()
            input.select()
          } catch {
            // Focus is best effort.
          }
        }
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            if (busyRef.current) return
            event.preventDefault()
            closeRenameDialog()
            return
          }
          if (event.key !== 'Tab' || dialogRef.current === null) return
          const focusable = Array.from(dialogRef.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
          )).filter((node) => node.getClientRects().length > 0)
          if (focusable.length === 0) return
          const first = focusable[0]
          const last = focusable[focusable.length - 1]
          const active = document.activeElement
          if (active === null || active === dialogRef.current || !dialogRef.current.contains(active)) {
            event.preventDefault()
            if (event.shiftKey) last.focus()
            else first.focus()
            return
          }
          if (event.shiftKey && active === first) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && active === last) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown, true)
        return () => {
          document.removeEventListener('keydown', onKeyDown, true)
          if (previous !== null && previous !== undefined && typeof previous.focus === 'function') {
            try {
              if (previous.isConnected !== false) previous.focus()
            } catch {
              // The row that opened the dialog may already be gone.
            }
          }
        }
      }, [])

      const close = () => {
        if (busyRef.current) return
        closeRenameDialog()
      }
      const kind = request.type === 'workspace' ? 'workspace' : 'session'
      const submit = async () => {
        if (busyRef.current) return
        const title = value.trim()
        if (title === '') {
          setError(t('rename.error.empty'))
          return
        }
        busyRef.current = true
        setBusy(true)
        setError('')
        try {
          await renameStarTarget(kind, request.targetId, title)
          closeRenameDialog()
        } catch (problem) {
          busyRef.current = false
          setBusy(false)
          setError(messageOf(problem))
        }
      }

      return h('div', {
        className: 'dcsa-overlay',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget) close()
        },
      },
        h('form', {
          ref: dialogRef,
          className: 'dcsa-dialog dcsa-rename-dialog',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-labelledby': 'dcsa-rename-title',
          tabIndex: -1,
          onSubmit: (event) => {
            event.preventDefault()
            void submit()
          },
        },
          h('div', { className: 'dcsa-dialog-head' },
            h('div', { className: 'dcsa-dialog-mark', 'aria-hidden': 'true' },
              h(ShapeIcon, { shape: 'star', color: '#f6b94d', size: 26 }),
            ),
            h('div', { style: { minWidth: 0, flex: 1 } },
              h('h2', { id: 'dcsa-rename-title', className: 'dcsa-dialog-title' }, t('rename.title.' + kind)),
              h('p', { className: 'dcsa-fixed-hint' }, t('rename.note.' + kind)),
            ),
          ),
          h('label', { className: 'dcsa-field' },
            h('span', { className: 'dcsa-field-label' }, t('rename.field')),
            h('input', {
              ref: inputRef,
              className: 'dcsa-input',
              type: 'text',
              value,
              disabled: busy,
              'aria-label': t('rename.field'),
              onChange: (event) => {
                setValue(event.target.value)
                if (error !== '') setError('')
              },
            }),
          ),
          error !== '' ? h('div', { className: 'dcsa-form-error', role: 'alert' }, error) : null,
          h('div', { className: 'dcsa-dialog-actions' },
            h('span', { className: 'dcsa-dialog-spacer' }),
            h('button', { type: 'button', className: 'dcsa-btn', disabled: busy, onClick: close }, t('common.cancel')),
            h('button', { type: 'submit', className: 'dcsa-btn dcsa-btn-primary', disabled: busy },
              busy ? t('rename.working') : t('common.save')),
          ),
        ),
      )
    }

    function StarEditorOverlay(props) {
      const app = useAppSnapshot()
      const t = translator(props)
      if (app.editor === null && app.renameDialog === null) return null
      return h(React.Fragment, null,
        app.editor === null ? null : h(StarEditorDialog, {
          key: 'star-' + app.editor.key,
          editor: app.editor,
          data: app.data,
          t,
        }),
        app.renameDialog === null ? null : h(RenameDialog, {
          key: 'rename-' + app.renameDialog.key,
          request: app.renameDialog,
          t,
        }),
      )
    }
    //#endregion

    //#region sidebar slots
    function SessionStarTrailing(props) {
      const app = useAppSnapshot()
      const t = translator(props)
      const targetId = String(props.sessionId)
      const star = findStar(app.data, 'session', targetId)
      if (star === undefined) return null
      const category = app.data.categories.find((entry) => entry.id === star.categoryId)
      const label = t('row.markerAria', { category: category ? category.name : t('category.uncategorized') })
      const appearance = appearanceOfStar(app.data, star)
      return h('span', {
        className: 'dcsa-row-marker',
        role: 'img',
        'aria-label': label,
        title: label,
      }, h(ShapeIcon, { shape: appearance.shape, color: appearance.color, size: 14 }))
    }

    function SessionStarAction(props) {
      const app = useAppSnapshot()
      const t = translator(props)
      if (app.phase !== 'ready') return null
      const targetId = String(props.sessionId)
      const star = findStar(app.data, 'session', targetId)
      const appearance = star === undefined ? null : appearanceOfStar(app.data, star)
      const sessionTitle = typeof props.displayTitle === 'string' && props.displayTitle.trim() !== ''
        ? props.displayTitle
        : t('editor.kind.session')
      const label = star
        ? t('row.editAria', { title: sessionTitle })
        : t('row.addAria', { title: sessionTitle })
      return h('button', {
        type: 'button',
        className: 'dcsa-row-action',
        'aria-label': label,
        title: t(star ? 'menu.edit' : 'menu.add'),
        onClick: (event) => {
          event.preventDefault()
          event.stopPropagation()
          openStarEditor({
            type: 'session',
            targetId,
            title: typeof props.displayTitle === 'string' ? props.displayTitle : '',
          })
        },
      }, star
        ? h(ShapeIcon, { shape: appearance.shape, color: appearance.color, size: 14 })
        : h(StarOutlineIcon, { size: 15 }))
    }
    //#endregion

    //#region plugin
    const inject = ['slots', 'locale', 'sidebarRightTabs', 'sidebarRight', 'uiWorkspace', 'contextMenus', 'sessions', 'workspaces']

    function mountStyles() {
      const STYLE_ID = 'dsh-content-star-ad-styles'
      const previous = document.getElementById(STYLE_ID)
      if (previous !== null) previous.remove()
      const style = document.createElement('style')
      style.id = STYLE_ID
      style.textContent = CSS
      document.head.appendChild(style)
      return () => {
        if (style.parentNode !== null) style.parentNode.removeChild(style)
      }
    }

    function registerContextMenus(ctx) {
      const menus = ctx.contextMenus
      if (menus === undefined || menus === null || typeof menus.register !== 'function') {
        console.warn('[dsh-content-star-ad] contextMenus is unavailable; row and Content_Star controls still work')
        return
      }
      ctx.effect(() => menus.register({
        id: 'content-star-ad.session',
        target: 'session',
        order: 350,
        resolve: (target) => {
          const starred = findStar(snapshot.data, 'session', String(target.sessionId))
          return [{
            id: 'content-star-ad.session-star',
            label: activeText(starred ? 'menu.edit' : 'menu.add'),
            run: () => {
              openStarEditor({
                type: 'session',
                targetId: String(target.sessionId),
                title: typeof target.displayTitle === 'string' ? target.displayTitle : '',
              })
            },
          }]
        },
      }), 'dsh-content-star-ad: session menu')
      ctx.effect(() => menus.register({
        id: 'content-star-ad.workspace',
        target: 'workspace',
        order: 200,
        resolve: (target) => {
          const starred = findStar(snapshot.data, 'workspace', String(target.workspaceId))
          return [{
            id: 'content-star-ad.workspace-star',
            label: activeText(starred ? 'menu.edit' : 'menu.add'),
            run: () => {
              openStarEditor({
                type: 'workspace',
                targetId: String(target.workspaceId),
                title: typeof target.displayTitle === 'string' ? target.displayTitle : '',
              })
            },
          }]
        },
      }), 'dsh-content-star-ad: workspace menu')
    }

    function apply(ctx) {
      runtime = ctx
      const bound = typeof ctx.locale.bind === 'function' ? ctx.locale.bind(NS) : undefined
      activeText = makeText(bound)

      ctx.effect(() => ctx.locale.register(NS, { en: EN, zh: ZH }), 'dsh-content-star-ad: dictionaries')
      ctx.effect(() => mountStyles(), 'dsh-content-star-ad: styles')

      ctx.effect(() => ctx.sidebarRightTabs.register({
        id: TAB_ID,
        kind: TAB_KIND,
        priority: 'extension',
        keepMounted: true,
        title: () => activeText('tab.title'),
        guide: [{
          id: GUIDE_ENTRY_ID,
          title: () => activeText('guide.title'),
          description: () => activeText('guide.description'),
        }],
      }), 'dsh-content-star-ad: tab type')

      ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab',
        key: TAB_ID,
        locale: NS,
      }, MyStarPanel)), 'dsh-content-star-ad: panel')

      ctx.effect(() => ctx.slots.inject('sidebar.session.row.trailing', () => ctx.slots.register({
        name: 'sidebar.session.row.trailing',
        id: 'content-star-ad.marker',
        order: 90,
        locale: NS,
      }, SessionStarTrailing)), 'dsh-content-star-ad: row marker')

      ctx.effect(() => ctx.slots.inject('sidebar.workspaces.session.row.action', () => ctx.slots.register({
        name: 'sidebar.workspaces.session.row.action',
        id: 'content-star-ad.star',
        order: 300,
        locale: NS,
      }, SessionStarAction)), 'dsh-content-star-ad: row star action')

      ctx.effect(() => installWorkspaceDecorations(), 'dsh-content-star-ad: workspace decorations')

      ctx.effect(() => ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay',
        id: 'content-star-ad.editor',
        order: 1000,
        locale: NS,
      }, StarEditorOverlay)), 'dsh-content-star-ad: star editor')

      registerContextMenus(ctx)

      if (snapshot.phase === 'initial') void loadFromHost()

    }

    return { inject, apply }
    //#endregion
  },
})
