# DSH-Content-Star-ad

**DeepSeek Harness（DSH）插件**：在 DSH 的右侧栏加入 `Content_Star`，用自定义的**分类、形状和颜色**收藏 session 或 workspace。它不是独立应用，离开 DSH 不会运行。

仓库：[zmq6931/dsh-content-star-ad](https://github.com/zmq6931/dsh-content-star-ad) · 开发者：[Andy (@zmq6931)](https://github.com/zmq6931) · License: [MIT](LICENSE)

## 在哪里看到它

- **右侧栏的 Start / 指南页**：在已有的工具卡片末尾（`More tools` 之前）多出一个 `Content_Star` 卡片。点它，右侧栏会打开 `Content_Star` 列表页。当前 DSH 会把 `More tools` 固定画在所有指南卡片最后，因此插件卡片排在它正上方。
- **左侧会话栏的 session 行**：鼠标移到某一行上，快速操作区里会多出一个星形按钮；点它打开「添加到 Content_Star」的小窗口。已经收藏的 session 行在休息状态下，会在时间之后显示你为它选定的形状和颜色。
- **左侧会话栏的 workspace 行**：悬停时同样会出现星形按钮；收藏后 workspace 名后面显示选定的彩色形状。
- **session / workspace 的右键菜单和「…」菜单**：多了 `添加到 Content_Star…` / `编辑 Content_Star…`。

## 怎么用

1. 把鼠标移到左侧一个 session 或 workspace 上，点星形按钮，或者在它的菜单里选 `Add to Content_Star`。
2. 选择分类，然后保存。**形状和颜色属于分类**：在「Edit Content_Star」或「Add to Content_Star」窗口里可以直接改所选分类的名字、形状和颜色（保存后该分类的所有 Star 一起更新）；没有合适的分类时可新建，并在同一张表单里设定新分类的样式。
3. 点右侧栏 Start 页里的 `Content_Star` 卡片，打开列表页。列表按分类分组；点一条 session 就会直接进入那个对话（和点击原来的 session 行是同一条导航路径），并尽量在新的 session 里重新打开 Content_Star 标签页。
   **当前打开的 session 如果也在列表里**，它所在的那一行会用主题色浅底、左侧强调线和 `Current` 徽章高亮，方便一眼认出当前是哪一个。
   如果当前 session 本身没有被收藏，但它所属的 workspace 已被收藏，则对应的 workspace Star 行会用同样的方式高亮并显示 `Current`。这就是「左侧当前 session 所在的 workspace」在只收藏 workspace 时的高亮回退；同一时刻只高亮一条：当前 session 的 Star 优先于 workspace 的 Star。
   **点开列表里的 session 后**，左侧会话树会自动把这一行滚到视野中并尽量居中；如果该 session 在折叠的 workspace 或 `Show more` 后面，会先展开/加载再滚过去。如果这一行本来就在视野内，则不会改变滚动位置。
4. 点没有子项列表的 workspace 收藏，会进入这个 workspace 最近更新的 session；如果它还没有 session，则打开该 workspace。**如果这个 workspace 下面还有已标星的 session，它就是一个可折叠的父级行：只有行首独立的箭头负责展开/收起下面的 session；点 workspace 行本身不会有任何动作（既不进入 workspace，也不折叠）**。点下面的 session 行则直接进入该对话。进入后，如果这个 session 本身没有被收藏，相应的 workspace Star 行会显示 `Current`；如果该 session 也被收藏，则高亮那一行 session Star。
5. `Edit star` 和右键菜单里的 `Edit star` 都会打开同一个窗口：可以改这个 Star 所属的分类、该分类的名字/形状/颜色，或移除 Star。分类标题行右侧的 `Edit category` 也能直接编辑分类（包括 Uncategorized）。第一次编辑 Uncategorized 并保存时，它变成真正的分类，原来所有未分类 Star 一起归入；分类标题行的 `Delete` 会先确认，删除分类时里面的 Star 会移到「未分类」。
6. 在 Content_Star 列表里**右键任意 Star**，可以 `Rename session…` 或 `Rename workspace…`。这会调用 DSH 自己的重命名 API，修改 session/workspace 的**真实标题**（不是只改收藏标签），也可以从这里的菜单直接编辑或移除 Star。
7. 右上角的 `Filter` 按钮会打开类别勾选面板。勾选或取消某一个类别会**立即**在后面的列表里显示/隐藏它，没有 Apply 或 Cancel；`Select all` / `Clear all` 也即时生效。点面板外面、按 `Esc` 或再点一次 `Filter` 只会关闭面板，不会撤销筛选。筛选结果会记住，**所有 session 的 Content_Star 面板共享同一份筛选状态，切换 session 时实时同步**；新建的分类默认显示。

## 功能细节

- Star 是**指向** session 或 workspace 的收藏，不复制会话，也不会把它从原来的 Workspace 列表中移走。
- 列表行从左到右是：**自定义分类图标 → workspace/session 图标 → 名字 → 其余信息**。workspace 用带浅填充的文件夹图标，session 用带三个点的圆形聊天气泡（父级 workspace 行和缩进的 session 子行相同）；行尾仍保留 `Workspace` / `Session` 文字徽章。类型图标是中性色，分类形状/颜色仍保留。
- 分类是单层的用户分组；一颗 Star 只属于一个分类，未指定时归入「未分类」。
- 分类按名称字母升序（不区分大小写，中文按拼音顺序）；**所有 session 行**（workspace 下面的子项，以及没有 workspace 的独立 session）也按显示名称用同一规则排序；同一分类里的顶层 workspace / session 行也按显示名称升序。只是显示排序，不改写 `categories` 或 Star 的存储顺序。隐式「未分类」组如存在则固定在最后。
- Filter 只影响 Content_Star 列表的显示，不改数据；全隐藏时显示一个可重新打开 Filter 的空状态。标题上的 `Stars: shown / total` 对应当前可见的 Star 数。
- **一个分类只有一种形状和一种颜色**。形状和颜色定义在分类上：改分类样式，该分类里所有 Star 一起更新；给 Star 换分类，它也立即使用新分类的样式。Star 编辑窗口里的名字、形状、颜色控件修改的是整个分类，不是单独改一颗 Star。
- **workspace 是父级，它下面已标星的 session 必须与它同一分类**。workspace 已分类时，给未标星 session 加标记会默认选中 workspace 的分类，其他分类仍然可见但不可选；已标星的 session 可以改分类，但保存时会连同 workspace 和这个 workspace 下所有已标星 session 一起改。未标星的 session 不受影响，也不会自动加入。若 workspace 还没标记、但下面已有分类不一致的已标星 session，第一次标记 workspace 会先弹出统一确认；同意则全部统一成所选分类，取消则什么都不改。
- **列表里 workspace 与它下面已标星的 session 是父子层级**：同一分类中，如果 workspace Star 下面还有已标星的 session（同一 workspace、同一分类），这些 session 不再和 workspace 平排，而是缩进显示在 workspace 行下方，左侧有一条竖线。workspace 行前面有**独立的折叠箭头按钮**和子项数量：点箭头只做展开/收起，不跳转；workspace 行剩余部分是不可点击的标签，点击它没有任何反应（不打开 workspace，也不切换展开状态）。点下面的 session 行才进入那个 session。折叠状态记在当前页面的 localStorage（`dsh-content-star-ad:collapsed-workspaces`），默认展开。没有标记 workspace、只标记了 session 的条目仍按原样平排显示。
- 「未分类」也可以 `Edit category`；第一次保存后会成为一个真正的分类（默认名 Uncategorized、琥珀色星形），原来的未分类 Star 一起移入。之后它和普通分类一样可改名、改样式。
- 提供 8 种分类形状（星形、圆形、方形、菱形、三角、六边形、爱心、四角星）和 12 种预设颜色，另外也可以用系统取色器挑任意颜色。
- 数据保存在当前 DSH profile 的 `content-star-ad.json`（例如 `~/.dsh/profiles/desktop/content-star-ad.json`）。刷新界面、重启 DSH 后仍在。浏览器不保存副本。
- 保存是乐观更新：界面立即响应；若写盘失败，面板会显示带 Retry 的错误条，底部标为 `Not saved`，不会假装已经保存成功。重试成功后才恢复 `Saved in this DSH profile`。
- 标题跟随 session / workspace 的当前名称。目标被归档或找不到时，收藏不会消失：会显示 `Archived` / `Not found` 徽标，条目不可打开，但仍可编辑或移除。
- Content_Star 列表的 Star 右键菜单可以直接重命名真实 session / workspace；session 走 `sessions.using → session.rename`，workspace 走 `workspaces.rename`。这是真正的重命名，会改变 DSH 中所有地方显示的名字，不只是收藏里的文字。
- 旧版（v1）的 Star 曾各自保存形状颜色。升级时每个分类沿用该分类里第一条 Star 的形状颜色，所有 Star 统一成分类样式；未分类的旧 Star 使用默认的琥珀色星形。原 v1 数据备份在 profile 下的 `content-star-ad.before-v2.bak.json`。
- 这个版本**不改动内置的灰色置顶（pin）★**。原来的置顶逻辑和排序照旧；Content_Star 是独立的收藏和彩色标记，所以被置顶的 session 可能同时出现灰色置顶标记和 Content_Star 的彩色形状。
- DSH 目前没有给 workspace 行提供装饰插槽。插件通过 `ui-workspace` 给每行标出的 `data-row-key="workspace:<id>"`、行内的标题块和操作区来同步装饰：在操作区补一个星形按钮，在标题块后插入彩色形状。它不修改 workspace 名称或 React 数据；DSH 升级若改动这些行内结构，这部分装饰需要跟着更新。

## 安装

从 GitHub 克隆本仓库：

```bash
git clone https://github.com/zmq6931/dsh-content-star-ad.git
```

在 DSH 的 **Plugins** 页面选择添加本地插件并选中本目录（或使用 DSH 的 bundle 安装入口）。插件在 profile 的 patch 中只占用一条：

```yaml
- insert:
    - id: content-star-ad
      name: 'dsh-content-star-ad'
```

显示名是 `DSH-Content-Star-ad`，包名是小写的 `dsh-content-star-ad`（npm 包名要求小写）。当前版本需要 DSH `^0.4.0-rc.2`。

## 版本兼容

- `dsh-content-star-ad@0.2.2`：DSH `^0.4.0-rc.2`（更新到 DSH 0.4 后的兼容版本）
- `dsh-content-star-ad@0.2.1`：DSH `^0.3.0-rc.5`

## 开发者

- **Andy** — [GitHub @zmq6931](https://github.com/zmq6931)
- 仓库：[zmq6931/dsh-content-star-ad](https://github.com/zmq6931/dsh-content-star-ad)
- 问题反馈：[GitHub Issues](https://github.com/zmq6931/dsh-content-star-ad/issues)
- 许可证：[MIT](LICENSE)

## 测试

仓库带一个不需要安装依赖的 Node 测试，覆盖 workspace → session 父子层级和折叠状态：

```bash
npm test
```

## 数据与权限

Host 半只注册一个绑定在 `127.0.0.1` 上的前缀 `/content-star-ad`：

- `GET /content-star-ad/state` 读取当前 profile 的保存数据。
- `PUT /content-star-ad/state` 用整份 JSON 替换保存数据。

路由拒绝跨站请求和非本机 Host；不调用模型，不发网络请求，不读会话日志。

## 文件结构

| 文件 | 作用 |
|---|---|
| `index.js` | Host 半：保存状态文件的 HTTP 路由与校验。 |
| `client.js` | Browser 半：右侧栏 tab、Start 卡片、session / workspace 行动作与彩色标记、弹出编辑器。 |
| `cordis.patch.yml` | 插入 `content-star-ad` 这个 Host 行。 |
| `locale/en.json`、`locale/zh.json` | Plugins 页的显示名与描述。 |
| `icon.svg` | 插件图标。 |

## 已知限制

- 指南页的 `Content_Star` 卡片在 `More tools` 上一行；`More tools` 是 DSH 的指南页固定页脚，公开插槽不能把卡片放到它后面。
- workspace 行的彩色标记和星形按钮是插件对 DSH 行内 DOM 的同步装饰（DSH 无公开插槽）；如果某次 DSH 升级改了 workspace 行的内部结构，它们可能需要适配，届时收藏本身仍在 Content_Star 列表里正常工作。
- 同一 profile 的两个窗口同时改 Content_Star 时，以最后一次保存为准（没有冲突合并）。
- 不支持分类拖拽排序、嵌套分类，或一颗 Star 属于多个分类。
- 折叠/展开分类和 workspace 子项的状态只记在当前页面的 localStorage；收藏数据本身保存在 profile JSON 文件。
