# Explo 架构

[English](STRUCTURES.md) · [部署与配置](GUIDE.zh-CN.md)

Explo 为 Ngwg 0.3 生成静态站点。每个页面都有独立的 HTML 文件。`demo/` 提供示例站配置和 Markdown 内容。

```mermaid
flowchart LR
  A[Markdown 和站点配置] --> B[Ngwg Core]
  B --> C[Ngwg-files 和 Ngwg-feature]
  C --> D[页面数据和 EJS 局部模板]
  E[HCT 色彩角色和翻译] --> D
  D --> F[静态 HTML 和首页批次]
  G[CSS 和浏览器模块] --> H[Bun 资源构建]
  H --> I[静态资源]
  B --> J[可选的 SEO 文件和搜索索引]
```

## 静态渲染

Core 划分文章批次并整理归档、分类和标签。`lib/view.cjs` 依据相邻文章的时间边界分配动态，根据可用内容和站点配置生成导航。`partial/shell.ejs` 组装公用侧栏、对话框和可替换的 `main` 区域。信息流、归档与阅读页各有独立模板。`lib/colors.cjs` 分别解析页面与站点的颜色来源、配色方案，输出静态深浅色角色。构建和浏览器通过 `lib/tones.js` 共用 Explo 和 Material 配色算法。Bun 打包字体和浏览器模块。`assets/` 存放 SVG 插图和许可文件。

`lib/covers.cjs` 为信息流、文章页头和分享元数据提供统一的头图地址。优先采用 Ngwg-files 给出的发布路径。对于文首字段仍为相对路径的插件版本，主题以 Markdown 所在目录为基准定位按原目录发布的图片。正文也引用这张图时，主题通过行内图片改写前后的地址索引定位发布文件。索引按需生成，作用域限于单次站点构建。`lib/srcset.js` 在页面渲染和片段加载时为响应式图片添加站点基础路径。

## 导航与页面生命周期

`src/main.js` 初始化外观、对话框、搜索和侧栏。`src/navigation.js` 根据页面归属决定常驻栏目，延迟确认悬浮目标后在共用滑动面板中切换栏目。临时预览覆盖正文，收起时面板内容随容器滑出，控件立即停止响应。窄屏将同一棵导航树移入模态抽屉。`src/pjax.js` 获取兼容的静态 HTML，同步元数据和菜单条目，再挂载新主内容。每次挂载都有独立的中止信号，用于注销观察器、监听和未完成的请求。原生链接提供无脚本访问方式。

## 配色偏好

`src/palette.js` 在页面挂载时合并读者偏好与页面设置。PJAX 同步替换静态配色规则。`src/image-colors.js` 按需加载，负责图片取色和额外的配色计算。浏览器用 Material Color Utilities 对本地缩略图中的颜色评分，按图片地址缓存取色结果。切页或修改偏好后，通过序号识别并丢弃过期结果。

## 分批加载

`src/feed.js` 观察信息流末端，从后续静态首页批次中提取卡片。横屏将下一张卡片追加到最短的行，竖屏按卡片实际高度计算网格跨度。浏览历史记录已读批次、滚动位置、筛选、排序与视图。返回时先恢复所需批次，再恢复位置。`src/reader.js` 每批并发获取至多四个正文片段，按顺序插入，随后处理代码、选项卡、图表、图片和目录。阅读器将 Markdown 选项卡内容移入 `@m3e/web` 次级标签面板，按组和选项的标识同步选择。两种加载流程共用 `src/ui.js` 的状态提示与重试控件。

`src/search.js` 从归档读取搜索目录，可选用 Ngwg-ext-search 补充正文。

## 示例站构建

`demo/package.json` 和 `demo/bun.lock` 固定 Ngwg Core 与 CLI 的 GitHub 版本。`demo/build.ts` 向 Core 传入 CLI 的插件安装脚本。预览和静态构建共用 `demo/ngwg.lock` 指定的四个插件，缓存位于 `demo/.ngwg/plugins/`。两种构建都读取当前检出的主题源码。开发服务器把输出写入临时目录，避免触发主题目录的文件监听。静态构建写入 `demo/public/`。
