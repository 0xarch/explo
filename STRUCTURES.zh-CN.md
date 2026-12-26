# Explo 架构

[English](STRUCTURES.md) / [部署与配置](GUIDE.zh-CN.md)

Explo 为 Ngwg 生成静态站点。每条公开路由都有完整页面。开启 PJAX 时，符合条件的路由还会生成精简的导航响应。`demo/` 提供示例站配置和 Markdown 内容。

```mermaid
flowchart LR
  A[Markdown 和站点配置] --> B[Ngwg Core]
  B --> K[Ngwg-files 解析 Markdown]
  K --> C[Explo 内嵌内容插件和站点辅助插件]
  C --> D[页面数据和 EJS 局部模板]
  E[HCT 色彩角色和翻译] --> D
  D --> F[完整页面和首页批次]
  D --> L[可选的 PJAX 专用页和正文分片]
  G[CSS 和浏览器模块] --> H[Bun 资源构建]
  H --> I[静态资源]
  B --> J[可选的 SEO 文件和搜索索引]
```

## 静态渲染

Core 应用发布规则后，内嵌辅助插件 `plugins/content` 通过 `ctx.theme` 和 `ctx.translations` 读取合并后的主题配置和翻译表。插件为本次构建复制页面，将文档从博客索引中分离，在 `site.pages` 中补齐文档分类概览。搜索和站点地图插件可以收录这些概览。`lib/collections.cjs` 负责文档分组及文章和动态的混排，结果保存在 `site.extra.explo`。

`theme.yaml` 声明由 `pjax` 开关控制的同名渲染变体。Ngwg-files 为同一路由准备两种产物，通过 Core 预留输出路径。`cards` 和 `404` 布局不生成变体。`partial/shell.ejs` 根据 `renderVariant.primary` 输出完整框架，或仅包含页面元数据、导航选中状态、可选配色覆盖和 `main` 的精简文档。两种产物共用信息流、归档和阅读页模板。`lib/view.cjs` 为两种产物统一计算当前栏目和展开的分组。

`lib/colors.cjs` 分别解析页面与站点的颜色来源、配色方案，输出静态深浅色角色。构建和浏览器通过 `lib/tones.js` 共用 Explo 和 Material 配色算法。Bun 打包字体和浏览器模块。`assets/` 存放 SVG 插图和许可文件。

Ngwg-files 在解析 Markdown 时处理本地 `cover` 和 `image`，在分段前为正文链接、图片、视频封面和 `srcset` 候选地址应用 `baseurl`。`lib/urls.cjs` 使用 `filesUrl()` 处理模板中的地址。Ngwg-ext-seo 负责解析 Open Graph 头图地址。

## 导航与页面生命周期

`src/main.js` 初始化外观、对话框、搜索和侧栏。`src/navigation.js` 根据页面归属决定常驻栏目，延迟确认悬浮目标后在共用滑动面板中切换栏目。临时预览覆盖正文，收起时面板内容随容器滑出，控件立即停止响应。窄屏将同一棵导航树移入模态抽屉。

`src/pjax.js` 请求目标目录的 `pjax.html`，校验路由、站点根路径、语言和内容后替换 `main`。侧栏保持挂载，客户端更新选中状态，保留仍匹配的文档分组，同步页面元数据和样式。浏览器历史保留公开地址、查询参数和锚点。响应不匹配或正文含可执行脚本时，浏览器加载完整页面。每次挂载都有独立的中止信号，用于注销观察器、监听和请求。导航开始时暂停旧页传输，取消导航后可恢复。

## 配色偏好

`src/palette.js` 在页面挂载时合并读者偏好与页面设置。PJAX 同步替换静态配色规则。`src/image-colors.js` 按需加载，负责图片取色和额外的配色计算。浏览器用 Material Color Utilities 对本地缩略图中的颜色评分，按图片地址缓存取色结果。切页或修改偏好后，通过序号识别并丢弃过期结果。

## 分批加载

插件通过 `deployTasks` 提交 `/page/N/cards.html`、超出 Core 文章分页范围的完整续页和搜索目录。Core 检查输出冲突，在同一个站点输出事务中发布。两类 HTML 布局共用 `partial/cards.ejs`。续页独立于站点页面集合。`src/feed.js` 观察信息流末端，按需加载卡片片段。横屏向最短的行追加卡片，竖屏按卡片实际高度排列。返回时恢复批次、筛选、排序、布局和滚动位置。无脚本链接指向完整续页。

内容插件在分段前使用 `parse5` 从完整 HTML 中提取二级和三级标题，按页面 URL 将标题 ID 和纯文本存入 `site.extra.explo.outlines`。阅读器模板为完整页面和 PJAX 专用页渲染相同的全文目录。没有符合条件的标题时，正文使用单栏布局。页面模板标记需要常驻导航面板的路由，宽屏首屏布局为面板预留空间。

完整页面直接包含全文。只有 PJAX 变体申请分段。博客列表的引言不经过阅读器，始终保持完整。对于分段响应，`partial/reader.ejs` 输出 `page.htmlSegments.first` 和有序的 `page.htmlSegments.urls`。`src/reader.js` 每批并发获取至多四个片段，按顺序插入，将已加载的标题与目录链接匹配以跟踪阅读位置，并处理代码、选项卡、图表和图片。两种加载流程共用 `src/ui.js` 的状态提示与重试控件。

`src/search.js` 读取 `assets/explo-catalog.json`，按 URL 合并可选的 Ngwg-ext-search 正文，保留公开目录的可见性规则与内容类型。

## 示例站构建

`demo/package.json` 和 `demo/bun.lock` 固定 Ngwg Core 与 CLI 的 GitHub 版本。`demo/build.ts` 可通过 `NGWG_CORE` 选择本地 Core，并向 Core 传入 CLI 的插件安装脚本。预览与静态构建共用 `demo/ngwg.yaml`、当前检出的主题源码和 `demo/ngwg.lock` 指定的插件，输出均写入 `demo/public/`。Core 负责监听变更，Ngwg-files 刷新 EJS 使用的 CommonJS 模块。
