# Explo

[简体中文](README.zh-CN.md) / [Configuration guide](GUIDE.md) / [Architecture](STRUCTURES.md)

Explo is a Material Design 3 Expressive theme for [Ngwg](https://github.com/Ngwgers). Publish a manual, a blog or both as a static site. The interface is available in English and Simplified Chinese.

![Explo home page with articles and short updates arranged by date](preview/home.png)

## Try the demo

Install [Bun](https://bun.sh/), Git and [Fish](https://fishshell.com/). Run these commands to preview the included site with the theme from your checkout.

```sh
git clone https://github.com/0xarch/explo.git
cd explo
bun install --frozen-lockfile
bun run dev
```

Open [localhost on port 4610](http://127.0.0.1:4610/) and edit a file in [demo/source](demo/source/). The first run downloads the pinned Ngwg tools and plugins. Run `bun run build` to generate `demo/public/`.

## Use Explo on your site

With [Ngwg CLI](https://github.com/Ngwgers/Ngwg-cli), set the active theme and add its source in your site's `ngwg.yaml`. Keep your other settings. Explo uses the default `files` and `feature` plugins.

```yaml
language: en_US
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

Add a chapter at `source/docs/index.md` or a dated post under `source/_posts/`. Set `url` and `baseurl` for your host, then run `ngwg build` and publish the contents of `public/`. See the [guide](GUIDE.md) for navigation, colors, search, comments and deployment under a subpath.

## Reading and browsing

- **Home feed** mixes posts with short updates. Browse across rows in landscape, scroll down in portrait or switch to a list. Filtering and date order apply across batches.
- **Navigation** groups chapters, years, categories and tags. Add custom menus to the rail and use the same destinations in the mobile drawer.
- **Reader** includes a page outline, synchronized tabs, code copying, image zoom, Mermaid diagrams and math. Try the [Markdown examples](demo/source/docs/markdown.md).
- **Preferences** follow the system color scheme and support a palette, reading size and reduced motion. Internal navigation uses PJAX with optional View Transitions.
- **Search** opens with Ctrl+K or Cmd+K. The [example configuration](demo/ngwg.yaml) includes a separate search index, feeds and a sitemap.

![Documentation with grouped chapters, tabs, a Mermaid diagram and a page outline](preview/docs.png)

The theme uses [@m3e/web](https://www.npmjs.com/package/@m3e/web), Material Color Utilities, Google Sans Flex and Material Symbols. Bundled third-party notices are in [assets/licenses](assets/licenses/).
