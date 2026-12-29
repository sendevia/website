# AGENTS.md — sendevia 个人网站

## 架构

这是一个基于 **VitePress 2** 与 **Material 3 Expressive (`@m3e/web`)** 搭建的个人博客网站。

技术栈：Vue 3.5+ + VitePress 2 + `@m3e/web` + TypeScript + VueUse 15 + Pinia 4 + SCSS（配套 `Stylelint`、`Oxlint`、`Prettier`）

- **每个变量/函数都需要简短的 TSDoc 注释**
- **确保代码简洁无冗余、运行高效、性能优秀并且命名符合项目规范，遵循 Vue SFC 约定与风格编写业务组件**
- **内容**：位于 `posts/` 目录下的 Markdown 文章，带有 frontmatter。启用简洁 URL，`posts/index.md` 重写为 `/`，`posts/tools/index.md` 重写为 `/tools/`
- **静态资源**：`public/`（包含本地子集图标字体 `public/assets/fonts/MaterialSymbolsOutlined.woff2` 与文章图片资源）
- **构建期 Markdown 插件**：位于 `.vitepress/markdown/`，包含 `customAnchor.ts`、`sectionWrapper.ts`、`symbol.ts`、`table.ts` 与统一入口 `index.ts`。全部插件基于 VitePress 导出的 `MarkdownRenderer` 严格类型化（零 `any`），由 `.vitepress/config.ts` 调用 `registerMarkdownPlugins(md)` 注册：
  - `sectionWrapper.ts`：将顶层标题及其后续内容包裹为 `<section class="headline-block">`
  - `customAnchor.ts`：生成行内标题锚点与 `AnchorLink` 复制组件
  - `table.ts`：为表格包裹带键盘滚动能力的 `.table-wrapper`，补充表头 `scope="col"` 并支持 `colspan` / `rowspan`
  - `symbol.ts`：解析 `%icon_name%` 或 `%icon_name:size%` 行内语法为 `<m3e-icon>`
  - Shiki 代码块容器在 `.vitepress/config.ts` 中通过 `codeTransformers` 注入 `tabindex="0"`、`role="region"` 与 `aria-label="代码块"`
- **自定义主题目录**：位于 `.vitepress/theme/`，包含 `layouts/`、`components/`（含工具子目录 `components/tools/`）、`composables/`、`data/`、`stores/`、`styles/`（含 `styles/components/tools/`）、`types/`、`utils/`。主题入口 `.vitepress/theme/index.ts` 仅全局注册 Markdown 注入所需的 `AnchorLink`，其余 SFC 均显式按需导入
- **工具组件**：位于小写 `.vitepress/theme/components/tools/`（对应样式 `.vitepress/theme/styles/components/tools/`），包含静态元数据注册表 `registry.ts`（导出 `TOOL_REGISTRY`）、`ToolCard.vue` 与 `MaterialSymbolDL.vue`
- **类型定义**：集中收敛于 `.vitepress/theme/types/`（`theme.ts`、`post.ts`、`m3e.ts`、`index.ts`），统一导出主题配置、文章与搜索结构以及 `@m3e/web` 交互句柄与事件详情类型
- **数据加载器**：位于 `.vitepress/theme/data/posts.data.ts`，使用 VitePress `createContentLoader` 在构建期提取文章元数据与纯文本搜索索引（`stripMarkdown`），按发布时间倒序输出
- **UI 组件原则（`@m3e/web` 优先）**：所有基础 Material 3 Expressive 交互组件直接使用 `@m3e/web` 提供的 Web Components（`m3e-*`），禁止重复实现按钮、卡片、输入框、芯片、状态层、弹窗、目录、分页、工具栏、提示条等基础原语。按需在 `.vitepress/theme/utils/m3e.ts` 中通过独立子路径（如 `@m3e/web/button`）客户端异步注册，禁止导入 `@m3e/web/all`
- **组合式工具优先使用 VueUse**：`@vueuse/core` 覆盖绝大多数浏览器与响应式能力，编写底层逻辑前优先查阅 `node_modules/.pnpm/@vueuse+core` 或[官方文档](https://vueuse.org/guide/)
- **状态管理（Pinia 4）**：位于 `.vitepress/theme/stores/`：
  - `theme.ts`（`useThemeStore`）：管理动态种子色与明暗主题模式（`auto` / `light` / `dark`），同步 `html.light` / `html.dark`、`document.documentElement.style.colorScheme` 与协调语义色板
  - `posts.ts`（`usePostsStore`）：以 `shallowRef` 保存不可变文章列表，构建按短链 ID、规范化 URL 与列表下标的 `Map` 索引，提供 O(1) 的短链、路径与相邻文章查询
  - `search.ts`（`useSearchStore`）：管理全文搜索面板激活状态与查询词
- **共享组合式函数**：位于 `.vitepress/theme/composables/`：
  - `useViewport.ts`：基于 `createSharedComposable` 共享视口尺寸、响应式断点与瀑布流列数
  - `useContentScroll.ts`：基于 `InjectionKey` 提供主滚动容器 `.content-flow` 引用与平滑回顶方法 `scrollToTop`
  - `useSearchHighlight.ts`：基于 W3C Text Fragments（`#:~:text=`）实现跨页搜索结果关键词高亮定位
- **主题工具层**：位于 `.vitepress/theme/utils/`：
  - `date.ts`：缓存原生 `Intl.DateTimeFormat` 与 `Intl.RelativeTimeFormat` 实例，提供本地化日期与相对时间格式化
  - `cookie.ts`：Cookie 读写封装，默认 `SameSite=Lax`，HTTPS 下自动附加 `Secure`
  - `navigation.ts`：外链判定、站内路径归一化与普通左键 SPA 导航拦截（`navigateSpa`）
  - `dialog.ts`：原生 `<dialog closedby="any">` 能力检测与 Safari 轻点外部关闭降级（`attachDialogLightDismiss`）
  - `colorPalette.ts`：基于 `@material/material-color-utilities` 生成并缓存五组扩展协调语义色（红/蓝/绿/黄/紫）
  - `env.ts`：客户端环境守卫 `isClient()`
  - `m3e.ts`：按独立子路径并行异步注册 `@m3e/web` 组件
  - `phrases.ts`：首页按时段随机问候短语库
  - `search.ts`：Markdown 纯文本剥离（`stripMarkdown`）与关键词上下文摘录（`extractSnippet`）
  - `snackbar.ts`：异步调用 `M3eSnackbar` 显示底部轻量提示条
- **主题与首屏渲染**：`.vitepress/config.ts` 声明 `<meta name="color-scheme" content="light dark">`、字体预加载与首屏内联主题初始化脚本；`layouts/Default.vue` 挂载 `components/SplashScreen.vue` 等待样式与 Web Components 就绪后平滑淡出，并通过 `<Teleport to="body">` 挂载 `<m3e-theme strong-focus>` 自动注入 `--md-sys-*` 系统令牌；`utils/colorPalette.ts` 注入与种子色协调的五组扩展语义色
- **SSR 兼容**：`.vitepress/config.ts` 已配置 `isCustomElement: (tag) => tag.startsWith("m3e-")`。访问 `window`、`document`、`sessionStorage`、定时器或注册 `m3e-*` 组件时必须使用 `utils/env.ts` 的 `isClient()` 守卫或 `<ClientOnly>` 隔离；文章正文 `<Content />` 保持服务端渲染以确保静态节点正常水合
- **SCSS**：样式文件统一位于 `.vitepress/theme/styles/`，与 Vue SFC 分离。根字体遵循标准 `1rem = 16px`

## `@m3e/web` 与 Vue 协作约定

1. **命名插槽**：向 `m3e-*` 自定义元素传插槽时使用原生 HTML `slot="icon"`、`slot="leading"`、`slot="header"` 等属性，不使用 Vue `v-slot`
2. **插槽互斥**：`m3e-card` 的默认插槽是命名插槽 `content` 的回退内容；卡片同时包含媒体区与正文区时，统一置于默认插槽内
3. **SPA 路由导航**：`m3e-nav-item`、`m3e-card`、`m3e-button` 等携带 `href` 的站内链接统一通过 `utils/navigation.ts` 的 `navigateSpa` 配合 VitePress `useRouter()` 拦截普通左键点击，保留原生 `href` 语义与无刷新切换体验
4. **轻量提示与弹窗**：提示反馈统一通过 `.vitepress/theme/utils/snackbar.ts` 调用 `M3eSnackbar`；设置类弹窗使用 `<m3e-dialog>`，自定义浮层与全屏预览层使用原生 `<dialog closedby="any">` + `.showModal()`（配合 `utils/dialog.ts` 的 `attachDialogLightDismiss` 降级）
5. **图标使用**：UI 图标使用 `<m3e-icon name="..." />`，Markdown 行内图标使用 `%icon_name%`（由 `.vitepress/markdown/symbol.ts` 转为 `<m3e-icon>`），确保所用图标已包含在 `public/assets/fonts/MaterialSymbolsOutlined.woff2` 中

## 命令

| 命令                  | 用途                                                 |
| --------------------- | ---------------------------------------------------- |
| `pnpm docs:dev`       | 本地开发服务器                                       |
| `pnpm docs:build`     | 生产构建 → `.vitepress/dist/`                        |
| `pnpm docs:build-cf`  | 使用 `git fetch --unshallow` 构建（用于 Cloudflare） |
| `pnpm docs:preview`   | 本地预览生产构建结果                                 |
| `pnpm typecheck`      | 运行 `vue-tsc --noEmit` 执行全量类型检查             |
| `pnpm lint`           | Stylelint + Oxlint + Prettier 全量检查与自动修复     |
| `pnpm lint:style`     | 仅运行 Stylelint 修复 SCSS 属性排序                  |
| `pnpm format`         | 自动格式化全部源文件                                 |
| `pnpm update-version` | **危险操作**：更新版本、提交、打标签并推送到远程仓库 |

最终阶段必须依次通过 `pnpm typecheck`、`pnpm lint` 与 `pnpm docs:build`。

## 前端规范

### 现代 Vue / VitePress / Web 标准编码约定

1. **Vue 3.5+ 特性**：
   - 使用 `useTemplateRef()` 获取模板 DOM 与组件实例引用，避免依赖同名魔法 `ref`
   - 使用响应式 Props 解构声明默认值（如 `const { showToolbar = true } = defineProps<Props>()`），保持组件定义简洁
   - 组件双向绑定使用 `defineModel()`
   - 使用 `useId()` 生成 SSR 安全的唯一关联 ID（用于 `<label for>`、`m3e-tooltip for`、`aria-controls`、`aria-activedescendant` 等）
   - 仅全局注册 Markdown 注入所需的 `AnchorLink`，其余 SFC 均显式按需导入
2. **组合式与 SSR 隔离**：
   - 跨组件共享的浏览器监听使用 `createSharedComposable` 包装，禁止在模块顶层直接调用组合式函数，避免 SSR 跨请求状态污染
   - 非响应式场景（如构建期数据加载器）直接使用原生 `Intl` API（通过 `utils/date.ts` 复用缓存实例），不使用响应式 `useDateFormat`
   - 事件回调与异步操作中的网络请求使用原生 `fetch` 配合 `AbortSignal.timeout()`，错误封装与日志记录通过 `{ cause }` 保留原始错误链
3. **原生模态对话框与顶层规范**：
   - 自定义浮层与模态层使用原生 `<dialog closedby="any">` + `.showModal()`（配合 `utils/dialog.ts` 的 `attachDialogLightDismiss` 降级），由浏览器原生提供顶层堆叠、背景 `inert`、焦点陷阱、`Escape` 关闭与焦点回退
   - `display: flex` 等布局声明仅写在 `[open]` 状态下，避免覆盖 UA 默认的 `dialog:not([open]) { display: none }`
   - 为 `dialog:modal`、`dialog::backdrop` 及内部嵌套滚动容器设置 `overscroll-behavior: contain`，防止滚动穿透
   - 顶层入场与出场过渡采用 `@starting-style` 配合 `transition-behavior: allow-discrete`，并遵守 `prefers-reduced-motion` 降级
4. **交互与性能**：
   - 正文图片等动态子节点的交互采用父容器事件委托（`Enter` 于 `keydown` 触发，`Space` 于 `keydown` 阻止默认滚动并于 `keyup` 触发），避免逐节点绑定与重复观察
   - DOM 样式计算遵循先批量读取后批量写入（Batch Read → Batch Write），避免强制同步布局；容器尺寸变化优先使用 `useResizeObserver` 配合 `useThrottleFn` 节流监听
5. **排版与视口**：
   - 全屏浮层或弹层的高度与最大高度优先使用动态视口单位 `dvh`
   - 悬停增强样式同时适配 `:focus-within` 或 `:focus-visible`，保证键盘焦点与触屏操作体验一致
6. **类型安全**：
   - 遵循 `tsconfig.json` 严格模式与 `.oxlintrc.json` 规则（零 `any`），Markdown 插件、数据加载器与主题模块均须具备完整类型标注

### W3C/无障碍规范

所有 Vue 组件必须遵循 W3C 标准和无障碍最佳实践：

1. **语义化 HTML** — 使用 `<button>`、`<nav>`、`<main>`、`<section>`、`<article>`、`<header>`、`<aside>` 等语义元素，避免 `div` 模拟交互控件
2. **ARIA 属性** — 正确使用 `aria-label`、`aria-current`、`aria-expanded`、`aria-controls`、`role` 等
3. **表单关联** — `<label>` 必须通过 `for`/`id` 或包裹方式关联 `<input>`，`m3e-text-field` 需提供 `label`
4. **表单验证** — 使用 `aria-invalid`、`aria-describedby` 或 `m3e-text-field` 的 `error` / `error-text`
5. **键盘导航** — 支持 Tab 键序、`Enter`/`Space` 激活、`Escape` 关闭、`Arrow` 选择
6. **焦点管理与焦点环** — 页面顶部提供跳至主内容的 `.skip-link`；`m3e-*` 组件通过 `<m3e-theme strong-focus>` 呈现强焦点环，原生交互控件与键盘可滚动容器通过 `Main.scss` 统一提供 `:focus-visible` 焦点环；模态/弹层激活时对背景内容设置 `inert` 并在关闭后回退焦点；禁用元素不参与聚焦
7. **图片** — 装饰性图设置 `alt=""` 与 `aria-hidden="true"`，信息图提供准确 `alt` 描述
8. **状态反馈** — 搜索结果计数、空状态与提示反馈使用 `role="status"`、`aria-live="polite"` 或 `M3eSnackbar`
9. **设备无关** — 不依赖单一交互方式（鼠标/触摸/键盘），悬停交互需同时适配焦点与触屏
10. **缩放适配** — 使用标准 `rem`/`em`/`%` 排版与流式网格，避免固定宽度阻断文字缩放或导致移动端横向溢出
11. **运动偏好** — 动画遵循 `prefers-reduced-motion` 媒体查询降级

### 命名规范

1. **组件名** — `PascalCase`：`NavBar.vue`、`ArticleMasonry.vue`
2. **组件 Props/Emits** — `camelCase`：`presetCategory`、`showToolbar`、`currentIndex`
3. **响应式变量** (`ref`/`computed`/`reactive`/`useLocalStorage`) — `camelCase`：`isNavExpanded`、`seedColor`、`activeIndex`
4. **纯常量** (编译期确定, `const` + 字面量/冻结对象) — `UPPER_CASE`：`PAGE_SIZE_OPTIONS`、`TOOL_REGISTRY`、`CACHE_MAX`
5. **函数** — `camelCase`：`navigateSpa()`、`attachDialogLightDismiss()`
6. **模板引用** (`useTemplateRef` 变量) — `camelCase`：`settingsDialogEl`、`dialogEl`、`contentFlowRef`
7. **HTML class (SCSS 嵌套)** — 根 class 使用组件名的 `PascalCase`，子元素使用简短描述性 `kebab-case`，通过 SCSS 嵌套表示层级：
   - 根：`class="MainLayout"`、`class="ArticleMasonry"`、`class="NotFound"`
   - 子：`class="topbar"`、`class="card-body"`、`class="rail-footer"`
   - 不使用 BEM 双下划线（`card__header`），不写冗余的完整前缀
8. **CSS 自定义属性** — `--kebab-case`：`--via-font-family`、`--md-sys-color-primary`、`--m3e-nav-rail-compact-width`
9. **SCSS Mixin** — `kebab-case`：`@include Mixin.typescale-style`、`@include Mixin.material-symbols`
10. **类型/接口** — `PascalCase`：`ThemeConfig`、`ThemeScheme`、`PostData`、`M3eDialogHandle`
11. **文件/目录** — 业务工具、数据加载器、组合式函数与工具组件子目录使用 `camelCase`（如 `colorPalette.ts`、`useViewport.ts`、`components/tools/`），组件与布局按 `PascalCase` 命名并与 `styles/` 下同名 SCSS 对应

## SCSS 设计令牌规范

编写样式时**优先使用 `@m3e/web/theme` 提供的系统令牌、`.vitepress/theme/styles/Tokens.scss` 扩展令牌与 `.vitepress/theme/styles/Mixin.scss` Mixin**，禁止硬编码等价数值：

- **圆角** — 使用 `var(--md-sys-shape-corner-*)`
- **颜色** — 使用 `var(--md-sys-color-*)`（含扩展协调色 `red`/`blue`/`green`/`yellow`/`purple`）
- **排版** — 使用 `@include Mixin.typescale-style("body-large")` 等排版 Mixin，禁止手动硬编码字号与行高
- **动效** — 使用 m3e 弹簧简写令牌（如 `var(--md-sys-motion-spring-fast-spatial)`、`var(--md-sys-motion-spring-default-effects)`）或标准时长/缓动令牌
- **组件定制** — 通过组件公开的 `--m3e-*` CSS 自定义属性微调外观，不侵入 Shadow DOM 内部结构
- **文件头部** — 若使用了 `Mixin`，在文件顶部添加 `@use "../Mixin";`（按实际相对路径调整）
- **属性排序自动化** — 项目通过 Stylelint 与 `stylelint-order` 自动排序 CSS 属性，规则见 `.stylelintrc.json`，运行 `pnpm lint` 或 `pnpm lint:style` 自动修复

## 草稿文章

草稿通过 frontmatter 中的 `draft: true` 控制。`.vitepress/theme/data/posts.data.ts` 仅在开发模式（`NODE_ENV === "development"`）下显示草稿，生产构建时自动隐藏。

## 版本管理

版本格式为 `YY.M.Commits`（例如 `26.7.475`）。`update-version` 脚本执行以下操作：

1. 统计当前提交数量，加 1
2. 替换 `package.json` 中的 `version` 字段
3. 提交、打标签并推送到 `origin/master`

Docker CI 工作流从 `package.json` 读取版本作为镜像标签。

## Docker 与 CI

- **Dockerfile**：两阶段构建——Node 构建阶段基于宿主机原生架构安装依赖并运行 `docs:build`；最终镜像基于 `nginx:1.30-alpine-slim` 以非 root 用户 `nginx` 配合 `nginx.conf` 提供 `/srv/www/` 静态服务与本机健康检查
- **docker-build.yml**：构建并推送多架构（amd64、arm64）镜像到 Docker Hub 与 GHCR。仅在 `master` 分支推送且修改了 `package.json`、`Dockerfile`、`nginx.conf` 或工作流本身时触发
