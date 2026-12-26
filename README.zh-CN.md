# Explo

[English](README.md) / [部署与配置](GUIDE.zh-CN.md) / [架构](STRUCTURES.zh-CN.md)

Explo 是一款采用 Material Design 3 Expressive 的 [Ngwg](https://github.com/Ngwgers) 静态主题。你可以单独发布文档或博客，也可以把两者放在同一个站点。界面支持简体中文和英文。

![Explo 首页按时间混排文章和动态](preview/home.png)

## 预览示例站

安装 [Bun](https://bun.sh/)、Git 和 [Fish](https://fishshell.com/)，然后在终端运行以下命令。示例站直接使用当前检出的主题源码。

```sh
git clone https://github.com/0xarch/explo.git
cd explo
bun install --frozen-lockfile
bun run dev
```

打开[本地预览](http://127.0.0.1:4610/)，修改 [demo/source](demo/source/) 中的 Markdown 即可查看效果。首次运行会下载锁定版本的 Ngwg 工具和插件。运行 `bun run build` 可将示例站生成到 `demo/public/`。

## 接入已有站点

使用 [Ngwg CLI](https://github.com/Ngwgers/Ngwg-cli)，在站点的 `ngwg.yaml` 中选用 Explo 并声明仓库地址，保留站点的其他设置。主题使用 Ngwg 默认提供的 `files` 和 `feature` 插件。

```yaml
language: zh_CN
theme:
  explo:
    trusted: true
themes:
  explo: https://github.com/0xarch/explo.git
```

```sh
ngwg install
ngwg dev
```

在 `source/docs/index.md` 编写文档首页，或在 `source/_posts/` 下添加带日期的文章。按部署位置设置 `url` 和 `baseurl`，运行 `ngwg build`，将 `public/` 中的文件上传到静态托管服务。导航、配色、搜索、评论和子路径部署方式见[配置指南](GUIDE.zh-CN.md)。

## 阅读与浏览

- **首页**混排文章和动态。横屏沿多行向右浏览，竖屏向下滚动，也可切换到列表。筛选和时间排序覆盖所有批次。
- **导航**按文档章节、年份、分类和标签组织内容。侧栏支持自定义二级菜单，手机抽屉使用相同的导航结构。
- **阅读页**提供页内目录、联动选项卡、代码复制、图片缩放、Mermaid 图表和数学公式。写法见 [Markdown 示例](demo/source/docs/markdown.md)。
- **外观**可跟随系统切换深浅色，支持调色板、字号和减少动态效果。站内导航使用 PJAX，在支持的浏览器上启用 View Transitions。
- **搜索**可用 Ctrl+K 或 Cmd+K 打开。[示例配置](demo/ngwg.yaml) 还启用了独立搜索索引、订阅源和站点地图。

![文档页包含章节导航、选项卡、Mermaid 图表和页内目录](preview/docs.png)

主题使用 [@m3e/web](https://www.npmjs.com/package/@m3e/web)、Material Color Utilities、Google Sans Flex 和 Material Symbols。随主题分发的第三方许可声明见 [assets/licenses](assets/licenses/)。
