# Explo 架构

[English](STRUCTURES.md) / [部署与配置](GUIDE.zh-CN.md)

Explo 为 Ngwg 0.3 生成静态站点。每个页面都有独立的 HTML 文件。`demo/` 提供示例站配置和 Markdown 内容。

```mermaid
flowchart LR
  A[Markdown 和站点配置] --> B[Ngwg Core]
  B --> K[Ngwg-files 解析 Markdown]
  K --> C[Explo 内嵌内容插件和站点辅助插件]
  C --> D[页面数据和 EJS 局部模板]
  E[HCT 色彩角色和翻译] --> D
  D --> F[静态 HTML 和首页批次]
  G[CSS 和浏览器模块] --> H[Bun 资源构建]
  H --> I[静态资源]
  B --> J[可选的 SEO 文件和搜索索引]
```

## 静态渲染

Core 应用发布规则后，内嵌辅助插件 `plugins/content` 通过 `ctx.theme` 和 `ctx.translations` 读取合并后的主题配置和翻译表。插件为本次构建复制页面，将文档从博客索引中分离，在 `site.pages` 中补齐文档分类概览。搜索和站点地图插件可以收录这些概览。`lib/collections.cjs` 负责文档分组及文章和动态的混排，结果保存在 `site.extra.explo`。

`lib/view.cjs` 根据内容集合和站点配置生成导航。`partial/shell.ejs` 组装公用侧栏、对话框和可替换的 `main` 区域。信息流、归档与阅读页各有独立模板。`lib/colors.cjs` 分别解析页面与站点的颜色来源、配色方案，输出静态深浅色角色。构建和浏览器通过 `lib/tones.js` 共用 Explo 和 Material 配色算法。Bun 打包字体和浏览器模块。`assets/` 存放 SVG 插图和许可文件。

Ngwg-files 在解析 Markdown 时处理本地 `cover` 和 `image`，在分段前为正文链接、图片、视频封面和 `srcset` 候选地址应用 `baseurl`。`lib/urls.cjs` 使用 `filesUrl()` 处理模板中的地址。Ngwg-ext-seo 负责解析 Open Graph 头图地址。

## 导航与页面生命周期

`src/main.js` 初始化外观、对话框、搜索和侧栏。`src/navigation.js` 根据页面归属决定常驻栏目，延迟确认悬浮目标后在共用滑动面板中切换栏目。临时预览覆盖正文，收起时面板内容随容器滑出，控件立即停止响应。窄屏将同一棵导航树移入模态抽屉。`src/pjax.js` 获取兼容的静态 HTML，同步元数据和菜单条目，再挂载新主内容。每次挂载都有独立的中止信号，用于注销观察器、监听和未完成的请求。原生链接提供无脚本访问方式。

## 配色偏好

`src/palette.js` 在页面挂载时合并读者偏好与页面设置。PJAX 同步替换静态配色规则。`src/image-colors.js` 按需加载，负责图片取色和额外的配色计算。浏览器用 Material Color Utilities 对本地缩略图中的颜色评分，按图片地址缓存取色结果。切页或修改偏好后，通过序号识别并丢弃过期结果。

## 分批加载

插件通过 `deployTasks` 提交 `/page/N/cards.html`、超出 Core 文章分页范围的完整续页和搜索目录。Core 检查输出冲突，在同一个站点输出事务中发布。两类 HTML 布局共用 `partial/cards.ejs`。续页独立于站点页面集合。`src/feed.js` 观察信息流末端，按需加载卡片片段。横屏向最短的行追加卡片，竖屏按卡片实际高度排列。返回时恢复批次、筛选、排序、布局和滚动位置。无脚本链接指向完整续页。

插件通过 `filesRequestSegments()` 为使用阅读器的普通页面申请分段。Ngwg-files 直接处理博文。`partial/reader.ejs` 渲染 `page.htmlSegments.first`，从 `filesSegments()` 获取有序地址，并在 `<noscript>` 中输出 `page.htmlSegments.remaining` 供无脚本阅读。PJAX 在挂载前移除备用节点。`src/reader.js` 每批并发获取至多四个片段，按顺序插入后处理目录、代码、选项卡、图表和图片。两种加载流程共用 `src/ui.js` 的状态提示与重试控件。

`src/search.js` 读取 `assets/explo-catalog.json`，按 URL 合并可选的 Ngwg-ext-search 正文，保留公开目录的可见性规则与内容类型。

## 示例站构建

`demo/package.json` 和 `demo/bun.lock` 固定 Ngwg Core 与 CLI 的 GitHub 版本。`demo/build.ts` 可通过 `NGWG_CORE` 选择本地 Core，并向 Core 传入 CLI 的插件安装脚本。预览与静态构建共用 `demo/ngwg.yaml`、当前检出的主题源码和 `demo/ngwg.lock` 指定的插件，输出均写入 `demo/public/`。Core 负责监听变更，Ngwg-files 刷新 EJS 使用的 CommonJS 模块。
