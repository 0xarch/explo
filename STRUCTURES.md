# Explo architecture

[简体中文](STRUCTURES.zh-CN.md) / [Setup](GUIDE.md)

Explo renders a static Ngwg 0.3 site. Each route has an HTML file. The demo in `demo/` supplies its own configuration and Markdown.

```mermaid
flowchart LR
  A[Markdown and configuration] --> B[Ngwg Core]
  B --> K[Ngwg-files Markdown parser]
  K --> C[Explo content plugin and site helpers]
  C --> D[View model and EJS partials]
  E[HCT roles and translations] --> D
  D --> F[Static HTML and feed batches]
  G[CSS and browser modules] --> H[Bun asset build]
  H --> I[Static assets]
  B --> J[Optional SEO files and search index]
```

## Rendering

Core applies publication rules before the embedded `plugins/content` helper runs. The helper reads the merged configuration and translations from `ctx.theme` and `ctx.translations`. It prepares build-local copies of parsed pages, separates documentation from blog indexes and creates missing category overviews in `site.pages`. Search and sitemap plugins see those overviews. `lib/collections.cjs` groups chapters and sorts posts and updates for `site.extra.explo`.

`lib/view.cjs` builds navigation from the collections and configured destinations. `partial/shell.ejs` composes the rail, dialogs and a replaceable `main` region. The feed, archive and reader have separate partials. `lib/colors.cjs` resolves page and site colors independently from the scheme and emits static light and dark roles. `lib/tones.js` supplies the same Explo and Material schemes to the build and the browser. Bun bundles fonts and browser modules. SVG artwork and notices live under `assets/`.

Ngwg-files resolves local `cover` and `image` fields during Markdown parsing and applies `baseurl` to links, images, posters and `srcset` in the body before segmentation. `lib/urls.cjs` uses `filesUrl()` for template URLs. Ngwg-ext-seo resolves the cover URL for Open Graph.

## Navigation and page lifetime

`src/main.js` initializes preferences, dialogs, search and the rail. `src/navigation.js` derives the persistent panel from the route. A delayed hover check selects the section in a shared sliding panel. Temporary previews overlay the page. The outgoing section stays visible during closing while its controls are inert. Compact screens reuse the rail inside a modal drawer. `src/pjax.js` fetches compatible HTML, synchronizes metadata and panel entries, and replaces the main region. Each mount has an abort signal for observers, listeners and requests. Native links provide a static fallback.

## Color preferences

`src/palette.js` combines reader choices with the settings on each mounted page. PJAX swaps the static color rules with the page. `src/image-colors.js` loads on demand to sample images and compute additional palettes. It scores a local thumbnail with Material Color Utilities. Samples are cached by URL across navigation. A revision check discards stale results after navigation or a preference change.

## Incremental content

The helper supplies `deployTasks` for `/page/N/cards.html`, complete continuation pages beyond Core’s article pagination and the search catalog. Core checks output conflicts and publishes the tasks in the site transaction. Both HTML layouts use `partial/cards.ejs`. The continuation routes stay outside the page collection. `src/feed.js` fetches card fragments as the reader approaches the end. Landscape places cards in the shortest row. Portrait uses intrinsic card heights. History restores batches, filters, ordering, layout and scroll position. Script-free links lead to complete HTML pages.

The helper requests segmentation for regular reader pages through `filesRequestSegments()`. Ngwg-files handles posts directly. `partial/reader.ejs` renders `page.htmlSegments.first`, reads the ordered URLs with `filesSegments()` and places `page.htmlSegments.remaining` in `<noscript>` for script-free reading. PJAX removes these fallback nodes before mounting a page. `src/reader.js` fetches up to four fragments concurrently and inserts them in order before enhancing headings, code, tabs, diagrams and images. Both loaders use `src/ui.js` for loading and retry controls.

`src/search.js` reads `assets/explo-catalog.json`. It merges optional Ngwg-ext-search text by URL, retaining the public catalog’s visibility rules and content labels.

## Demo build

`demo/package.json` and `demo/bun.lock` pin Ngwg Core and CLI from GitHub. `demo/build.ts` accepts a local `NGWG_CORE` checkout and passes the CLI plugin installer to Core. Preview and static builds use the same `demo/ngwg.yaml`, checked-out theme and plugins pinned in `demo/ngwg.lock`. Both write to `demo/public/`. Core watches for changes and Ngwg-files refreshes the CommonJS modules used by EJS.
