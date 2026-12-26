# Explo architecture

[简体中文](STRUCTURES.zh-CN.md) / [Setup](GUIDE.md)

Explo renders a static Ngwg site. Each public route has a complete document. With PJAX enabled, eligible routes also have a smaller navigation response. The demo in `demo/` supplies its own configuration and Markdown.

```mermaid
flowchart LR
  A[Markdown and configuration] --> B[Ngwg Core]
  B --> K[Ngwg-files Markdown parser]
  K --> C[Explo content plugin and site helpers]
  C --> D[View model and EJS partials]
  E[HCT roles and translations] --> D
  D --> F[Complete documents and feed batches]
  D --> L[Optional PJAX documents and reader fragments]
  G[CSS and browser modules] --> H[Bun asset build]
  H --> I[Static assets]
  B --> J[Optional SEO files and search index]
```

## Rendering

Core applies publication rules before the embedded `plugins/content` helper runs. The helper reads the merged configuration and translations from `ctx.theme` and `ctx.translations`. It prepares build-local copies of parsed pages, separates documentation from blog indexes and creates missing category overviews in `site.pages`. Search and sitemap plugins see those overviews. `lib/collections.cjs` groups chapters and sorts posts and updates for `site.extra.explo`.

`theme.yaml` declares a `pjax` render variant gated by the `pjax` setting. Ngwg-files prepares both outputs under the same route and reserves paths through Core. `cards` and `404` are excluded. `partial/shell.ejs` uses `renderVariant.primary` to emit the complete shell or a compact document with the page metadata, navigation selection, optional color overrides and `main`. Both outputs share the feed, archive and reader partials. `lib/view.cjs` computes the same active destination and open groups for both outputs.

`lib/colors.cjs` resolves page and site colors independently from the scheme and emits static light and dark roles. `lib/tones.js` supplies the same Explo and Material schemes to the build and the browser. Bun bundles fonts and browser modules. SVG artwork and notices live under `assets/`.

Ngwg-files resolves local `cover` and `image` fields during Markdown parsing and applies `baseurl` to links, images, posters and `srcset` in the body before segmentation. `lib/urls.cjs` uses `filesUrl()` for template URLs. Ngwg-ext-seo resolves the cover URL for Open Graph.

## Navigation and page lifetime

`src/main.js` initializes preferences, dialogs, search and the rail. `src/navigation.js` derives the persistent panel from the route. A delayed hover check selects the section in a shared sliding panel. Temporary previews overlay the page. The outgoing section stays visible during closing while its controls are inert. Compact screens reuse the rail inside a modal drawer.

`src/pjax.js` requests `pjax.html` inside the destination directory and checks its route, site root, language and content before swapping `main`. The rail stays mounted. The client updates its selection, preserves a matching documentation group and synchronizes page metadata and styles. History retains the public URL, query and fragment. An incompatible response or executable page script triggers native navigation. Each mount has an abort signal for observers, listeners and requests. A pending visit suspends outgoing transfers and a cancelled visit can resume them.

## Color preferences

`src/palette.js` combines reader choices with the settings on each mounted page. PJAX swaps the static color rules with the page. `src/image-colors.js` loads on demand to sample images and compute additional palettes. It scores a local thumbnail with Material Color Utilities. Samples are cached by URL across navigation. A revision check discards stale results after navigation or a preference change.

## Incremental content

The helper supplies `deployTasks` for `/page/N/cards.html`, complete continuation pages beyond Core’s article pagination and the search catalog. Core checks output conflicts and publishes the tasks in the site transaction. Both HTML layouts use `partial/cards.ejs`. The continuation routes stay outside the page collection. `src/feed.js` fetches card fragments as the reader approaches the end. Landscape places cards in the shortest row. Portrait uses intrinsic card heights. History restores batches, filters, ordering, layout and scroll position. Script-free links lead to complete HTML pages.

The content plugin uses `parse5` to read level two and three headings from the complete HTML before segmentation. It stores their IDs and plain text by page URL in `site.extra.explo.outlines`. The shared reader partial renders the full outline in both documents. Pages without matching headings use a single column. The shell marks routes with a persistent navigation panel so the wide layout reserves its space on first paint.

The primary document contains the full body. Only the PJAX variant requests segmentation. The blog introduction stays whole because the feed has no reader. For segmented responses, `partial/reader.ejs` emits `page.htmlSegments.first` and the ordered `page.htmlSegments.urls`. `src/reader.js` fetches up to four fragments concurrently and inserts them in order. It matches each loaded heading to its existing outline link for scroll tracking and enhances code, tabs, diagrams and images. Both loaders use `src/ui.js` for loading and retry controls.

`src/search.js` reads `assets/explo-catalog.json`. It merges optional Ngwg-ext-search text by URL, retaining the public catalog’s visibility rules and content labels.

## Demo build

`demo/package.json` and `demo/bun.lock` pin Ngwg Core and CLI from GitHub. `demo/build.ts` accepts a local `NGWG_CORE` checkout and passes the CLI plugin installer to Core. Preview and static builds use the same `demo/ngwg.yaml`, checked-out theme and plugins pinned in `demo/ngwg.lock`. Both write to `demo/public/`. Core watches for changes and Ngwg-files refreshes the CommonJS modules used by EJS.
