# Explo 部署与配置

[English](GUIDE.md) / [README](README.zh-CN.md) / [架构](STRUCTURES.zh-CN.md)

## 运行示例站

准备 Git、Fish 和 Bun。示例站使用 Bun 1.4.5 验证。首次安装需要访问 GitHub 和 npm。

```sh
git clone https://github.com/0xarch/explo.git
cd explo
bun install --frozen-lockfile
bun run dev
```

打开[本地预览](http://127.0.0.1:4610/)，修改 `demo/source/` 下的 Markdown 或当前仓库中的主题文件。
按 Ctrl+C 停止预览。
`bun run build` 将静态站点写入 `demo/public/`。

## 接入已有站点

使用 [Ngwg CLI](https://github.com/Ngwgers/Ngwg-cli) ≥ 0.3.0 及默认的 `files` 和 `feature` 插件。Core 需要提供 `ctx.theme` 和 `ctx.translations`，Ngwg-files 需要提供 `page.htmlSegments`。已验证的提交见[示例站依赖](demo/package.json)和[插件锁文件](demo/ngwg.lock)。将下列设置合入站点的 `ngwg.yaml`，使用 `theme` 选择主题，在 `themes` 中声明来源。完整默认值见 [theme.yaml](theme.yaml)。界面语言可选 `zh_CN` 或 `en_US`。

```yaml
language: zh_CN
themes:
  explo: https://github.com/0xarch/explo.git
theme:
  explo:
    trusted: true
    per_page: 6
    pjax: true
    appearance:
      mode: system
      color: iris
      scheme: Explo
    docs:
      path: /docs/
    search:
      enabled: true
      limit: 12
```

在站点根目录运行 `ngwg install` 安装组件。使用 `ngwg dev` 预览，使用 `ngwg build` 生成静态站点。默认输出目录为 `public/`。如需固定主题和插件版本，运行 `ngwg lock` 并将站点的 `ngwg.lock` 纳入版本控制。

## 组织内容

| 来源 | 用途 |
| --- | --- |
| `source/docs/index.md` 和 `source/docs/*.md` | 用 `categories` 分组，用数字 `order` 排序。其他位置的文档设置 `layout: doc` |
| `source/_posts/2026-06-01-note.md` | 文章支持 `title`、`description`、`date`、`updated`、`author`、`cover`、`tags`、`categories`、`pinned` |
| `source/blog/index.md` | `layout: blog` 提供全部文章视图。省略该页时，首页文章计数指向归档 |
| `source/updates/index.md` | 设置 `layout: updates` 和 `title: 动态`，栏目标题也用作导航名称 |
| `source/about/index.md` | 公开的关于页自动加入默认导航 |
| `source/images/` | 图片可用 `/images/name.webp` 等站内路径 |

文档二级菜单按分类分组。使用 `categories: [入门, 参考]` 可让一篇文档出现在多个分类中，单分类也可以用 `category: 入门`。未填写分类时归入“未分类”。同一篇文档在首页、搜索和上一篇／下一篇中只出现一次。文档忽略 `tags`，正文 Chip 和搜索只使用分类元数据。

内容插件在 `docs.path` 下为每个文档分类生成概览，如 `/docs/topics/reference/`。地址冲突时自动追加数字后缀。已发布的 `doc-category` 源页面优先。要自定义“入门”分类的地址、标题和引言，可创建 `source/docs/topics/start.md`。文件路径决定访问地址。主题在正文下按 `order` 列出该分类的公开文档，概览本身不计入篇数。省略 `category` 可为“未分类”建立概览。

```markdown
---
layout: doc-category
title: 入门指南
category: 入门
---
从安装和配置开始。
```

首页信息流混排文章和动态，选择“动态”即可只看动态。`layout: updates` 栏目首页所在的目录决定栏目地址。

每条动态与栏目首页放在同一目录。例如将下面这条动态保存到 `source/updates/2026-06-16-lake.md`。

```markdown
---
title: 风起之前
date: 2026-06-16 17:20
location: 北岸
---
湖面只剩下一艘帆船。我在车票背面画下了对面的山脊。
```

保留 `/`、`/page/` 和 `/archives/` 给生成器。`per_page` 控制每批博文和动态的合计条数，也适用于只有动态的站点。置顶项优先，组内按时间倒序排列，时间相同的博文排在动态前。批次大小不限制总条数。横屏时卡片沿多行向右延伸。可在卡片上滚动鼠标滚轮、横向滑动或使用方向按钮浏览。滚到两端后，继续向外滚动滚轮即可上下浏览页面。竖屏时沿页面向下浏览。列表视图始终纵向排列。接近末尾时自动续载，首页地址保持不变。用相连的按钮选择全部、文章或动态，以及最新优先或最早优先。筛选和排序作用于完整内容，必要时读取剩余批次。侧栏的分类入口可浏览各分类。独立博客页也可用分类芯片筛选，再次点击同一项取消筛选。浏览器返回时恢复筛选、布局与阅读位置。关闭 JavaScript 时可用“加载更多”链接。

博文若在文首设置 `cover` 或 `image` ，将在信息流卡片和文章页头展示对应图片。

相对路径从 Markdown 文件所在的目录开始计算。例如对 `source/_posts/trips/lake.md`，`cover: lake.jpg` 指向 `source/_posts/trips/lake.jpg`，`cover: ../images/lake.svg` 指向 `source/_posts/images/lake.svg`。本地文件须位于 `source_dir` 内。站点路径以 `/` 开头，例如 `/images/lake.jpg`。Explo 为本地地址添加 `baseurl`，也支持完整的 HTTPS 地址。可参考[示例博文](demo/source/_posts/2026-06-18-expressive.md)。

`hidden: true` 从公开列表、导航和 Explo 搜索框中隐藏内容，页面直链仍可访问。`disable_adjacent: true` 隐藏相邻篇目链接。

直接访问或刷新页面时会加载全文，禁用 JavaScript 也可阅读。PJAX 站内导航时，Ngwg-files 可以在块级元素之间切分长博文、文档和普通页面。`plugins.files.option.segment_threshold` 设置触发分段的 HTML 长度，默认 8000 字符。`plugins.files.option.chunk_size` 设置片段目标长度，默认 4000 字符，负值关闭全站分段。在文首设置 `no_segment: true` 可让单页在 PJAX 导航时也保持完整。

正文的二、三级标题生成目录。阅读页支持代码复制、图片放大、联动的次级选项卡、提示块、Mermaid 和公式。方向键移动选项卡焦点，回车或空格选中。公式可在文首设置 `tex: true`，详见 [Markdown 示例](demo/source/docs/markdown.md)。复制功能需要剪贴板权限。

## 配置侧栏

`navigation` 留空时按首页、文档、归档、分类、标签、动态、关于排列，自动省略缺少内容的入口。设置该数组可指定顺序、选择内置入口并插入自定义菜单。`links` 接受同样的自定义对象，追加到末尾。超过七个入口时，第七个及后续入口收进“更多”。下面的配置放在 `theme.explo` 下。

```yaml
navigation:
  - home
  - docs
  - archive
  - categories
  - tags
  - updates
  - name: 探索
    icon: explore-outline
    children:
      - { name: 关于, url: /about/ }
      - { name: Ngwg, url: https://github.com/Ngwgers }
```

自定义项使用 `name`、`url` 和可选的 Material Symbols 图标名 `icon`。提供 `children` 时，父项的 `url` 可省略。填写后它会成为二级菜单首个链接。站内地址从 `/` 开始，外部地址使用完整 HTTP 或 HTTPS 网址。

- 鼠标在入口停留 200 毫秒后预览二级菜单，移入面板可继续浏览，移出时回到当前栏目。各栏目共用一个面板，滑入与滑出各用 300 毫秒。宽度达到 1200 像素时，当前页面所属的二级栏常驻。840 至 1199 像素时，二级栏覆盖内容。键盘使用右方向键进入，左方向键或 Esc 返回。窄于 840 像素时，从左上角打开抽屉，返回箭头或 Esc 回到上级，点击遮罩关闭。
- 归档展开当前文章所属年份，其他页面优先展开今年，没有当年文章时展开最近年份。展开年份、分类或标签可查看组内全部公开文章。点击分类或标签名可直接打开对应的列表页。
- 首页续载与分段正文共用加载状态。请求超过 200 毫秒才显示指示器，减少动态效果时保留文字。请求失败可原地重试。切页取消未完成的请求。

## 页面过渡

PJAX 默认开启。请使用支持 `render_variants` 和输出路径预留的 Ngwg-files 与 Ngwg Core。示例站在 `demo/package.json` 和 `demo/ngwg.lock` 中锁定了可配套使用的版本。

```yaml
pjax: true
```

部署时保留整个输出目录，包括 `pjax.html`、`seg/` 和信息流批次。从站内进入 `/posts/example/` 时，浏览器请求 `/posts/example/pjax.html`，地址栏、历史记录和分享链接均保留公开地址。专用页缺失或无效时，浏览器会加载完整页面。

外链、下载、页内锚点和带 `data-no-pjax` 的链接由浏览器处理。含可执行正文脚本的页面整页加载。设置 `pjax: false` 后，全站使用整页导航，构建时省略 PJAX 专用页和正文分片，信息流仍可连续加载。

## 外观与导航过渡

点击月亮切到深色，点击太阳切到浅色。选中与系统一致的配色时恢复自动跟随，系统配色变化也会清除手动覆盖。`appearance.mode` 可设置为 `system`、`light` 或 `dark`，用于首次访问。

`<color>` 指 MD3 颜色类型，如 `primary` `primary_container` `secondary` `secondary_container` `tertiary` `tertiary_container` `surface` `outline`。

### 选择颜色来源和配色方案

`appearance.color` 决定用哪种颜色作为种子，`appearance.scheme` 决定如何生成深浅两套文字、背景、按钮等颜色。在 `ngwg.yaml` 的 `theme.explo` 下使用以下配置，站点就会跟随图片取色。

```yaml
appearance:
  color: auto
  scheme: Explo
hero:
  image: /images/inlet.webp
```

| `color` | 颜色来源 |
| --- | --- |
| `auto` | 阅读博文时优先从头图 `cover` 或 `image` 取色。头图缺失或无法取色时使用首页主图。其他页面使用首页主图 |
| `hero` | 全站使用 `hero.image`，跳过博文头图。`hero.image` 留空时使用主题内置的风景插图 |
| `"#006c51"` 或 `"#063"` | 固定颜色。须加引号，避免 YAML 将 `#` 识别为注释 |
| `iris`（默认）、`ocean`、`forest`、`rose`、`amber` | 预设种子色依次为 `#625886`、`#005eb9`、`#006c51`、`#ab295c`、`#925000` |

浏览器在本地从缩略图取色。跨域图片需要图片服务器通过 CORS 允许读取像素。图片加载失败或没有合适的彩色像素时，主题会跳过该图。等待取色、所有图片均不可用或关闭 JavaScript 时，图片模式使用 `iris`。种子色用于生成整套配色，界面主色可能与原始色值略有不同。

| `scheme` | 效果 |
| --- | --- |
| `Explo`（默认） | 主色沿用种子色相，背景接近中性灰，第三色相偏移 60° |
| `TonalSpot` | 主色彩度适中，背景带柔和的色调 |
| `Expressive` | 主色色相偏离种子色，强调色之间的色相变化较大 |
| `Vibrant` | 高彩度主色 |
| `Rainbow` | 中性背景搭配多彩的强调色 |
| `FruitSalad` | 偏移主色和次要色的色相，第三色保留种子色相 |
| `Neutral` | 整体降低彩度 |
| `Monochrome` | 灰阶配色 |
| `Content` | 主色容器接近种子色，第三色选用邻近色 |
| `Fidelity` | 主色容器接近种子色，第三色选用互补色 |

九种 Material 方案使用 Material Color Utilities 的标准对比度。方案名忽略大小写、空格、连字符和下划线，例如 `tonal-spot` 对应 `TonalSpot`。

### 页面设置

可在 Markdown 页头单独指定 `color` 或 `scheme`。省略或无效的字段继承站点对应的设置。下面这篇文章使用自己的头图和 `Vibrant` 方案。

```markdown
---
title: 夕照
cover: /images/sunset.webp
appearance:
  color: auto
  scheme: Vibrant
---
```

外观面板横屏时在按钮旁打开，竖屏时居中。点击色块选择预设色，点击取色器跟随首页主图，选择“自动取色”优先使用文章头图，选择“自定义”指定颜色。展开“配色方案”可以单独切换方案。两项设置各自按读者手动选择、当前页面、站点配置的顺序生效。浏览器在当前设备保存选择。“恢复默认”清除这两项手动选择并恢复当前页面的配色，保留字号与深浅色偏好。

### 首页

`hero.title`、`hero.description` 和 `hero.image` 覆盖标题、简介和插图。宽屏插图按容器裁切，主体宜居中。`github`、`announcement` 和 `footer` 指定仓库、公告与页脚。`docs.edit` 填写指向源目录且以斜杠结尾的编辑地址。

在 `theme.explo` 下配置首页主按钮。下例将按钮指向归档，纯博客站点也可以使用。

```yaml
hero:
  action:
    enabled: true
    icon: calendar-month-outline
    text: 浏览归档
    url: /archives/
    color: <color>
```

- `enabled: false` 隐藏该按钮，保留文章和动态计数。
- `url` 接受站内路径、HTTP 或 HTTPS 地址以及 `"#feed"` 等页面锚点。留空时指向首篇公开文档。未指定地址且没有文档时，按钮隐藏。
- `text` 留空时使用当前语言的“开始阅读”。`icon` 使用 Material Symbols 名称，默认为 `auto-stories-outline`，填 `""` 可隐藏图标。

### 文章高亮

通过设置 `tint: <color>` 使文章在首页以对应的颜色高亮显示。

全局设置：

```yaml
highlight:
  type: all # type: post | type : update
  tint:
    - <color>
    - ...
```

- `highlight.type` 指定应用在哪些类型的卡片中。
- `highlight.tint` 数组按顺序将着色分配给经 `highlight.type` 过滤后的卡片。

## 搜索与发布

按 Ctrl+K 或 Cmd+K 打开搜索。内容插件生成 `assets/explo-catalog.json`，包含公开内容的标题、类型、标签、分类、描述及每条约 1800 字符正文。设置 `theme.explo.search.enabled: false` 可关闭搜索框和目录生成。

Explo 推荐三个可选插件。按需将对应条目写入站点 `ngwg.yaml` 的 `plugins` 下，依次运行 `ngwg install` 和 `ngwg build`。

```yaml
plugins:
  seo: {}
  search: {}
  license: {}
```

- `seo` 根据配置提供页面元数据、订阅源和站点地图。
- `search` 按公开目录中的 URL 补充正文，覆盖文章、文档和动态。
- `license` 为 SPDX 标识符和表达式提供许可全名和参考链接。

### 文章许可

在 `ngwg.yaml` 中设置 `theme.explo.license`，可在每篇博文末尾展示许可卡片。留空时隐藏卡片。文档、动态和独立页面不继承文章许可。

```yaml
theme:
  explo:
    license: CC-BY-4.0
```

单篇博文 front matter 中的 `license` 会覆盖全站设置。填写 `license: false` 可隐藏该篇博文的许可卡片。

- `license: UNLICENSED` 保留原始声明，并按站点语言说明作者保留所有权利、未授予使用许可。此项无需启用 `license` 插件。
- `license: Unlicense` 指定 The Unlicense，仅在按该许可条款发布文章时使用。
- `license: "MIT OR Apache-2.0"` 展示完整表达式。卡片保留 `AND`、`OR` 和 `WITH`。启用 `license` 插件后，卡片还会列出已识别的 SPDX 许可和例外条款的全名，并在有地址时提供相应链接。

自定义条款可在上述任一位置填写名称及可选的链接，无需启用插件。

```yaml
license:
  name: 本站转载条款
  url: /terms/
```

### Giscus 评论

在公开仓库中启用 GitHub Discussions 并安装 Giscus 应用。在 [giscus.app](https://giscus.app/zh-CN) 选择仓库、讨论分类和展示选项。将生成的整段 `<script>…</script>` 粘贴到 `ngwg.yaml` 的 `theme.explo.comments.giscus` 下。脚本每一行都要比 `giscus: |` 多缩进一级。请用自己生成的脚本替换下方示例。

```yaml
theme:
  explo:
    comments:
      giscus: |
        <script src="https://giscus.app/client.js"
                data-repo="OWNER/REPOSITORY"
                data-repo-id="REPOSITORY_ID"
                data-category="Announcements"
                data-category-id="CATEGORY_ID"
                data-mapping="pathname"
                data-strict="1"
                data-reactions-enabled="1"
                data-emit-metadata="0"
                data-input-position="top"
                data-theme="preferred_color_scheme"
                data-lang="zh-CN"
                data-loading="lazy"
                crossorigin="anonymous"
                async>
        </script>
```

Explo 在构建时读取 Giscus 配置。直接访问和 PJAX 切页时，主题都会自动挂载官方评论组件。使用 `data-loading="lazy"` 时，浏览器在读者接近评论区时加载讨论。若要打开页面就请求讨论，使用 `data-loading="eager"`。

将 `giscus` 留空可关闭全站评论。在单页 front matter 中设置 `comments: false` 可关闭该页评论。

### 部署

发布前更新 `demo/ngwg.yaml` 中的站名、简介、语言、GitHub 和 `url`。
`url` 使用站点源地址，`baseurl` 使用 `/` 或 `/guide/` 等发布路径。
Ngwg-files 为 Markdown 正文中以 `/` 开头的站内路径补齐前缀。运行 `bun run build`，上传 `demo/public/` 的全部内容，保留目录结构并启用目录索引。
将错误页设为 `404.html`，通过 HTTP 或 HTTPS 访问。

## 许可

本主题使用 [人类开放源代码许可证](./LICENSE) 许可。

主题包含原创 SVG 插图。Google Sans Flex、Material Symbols、Lit 和 @m3e/web 的许可文件位于 `assets/licenses/`。
