# Explo architecture

[简体中文](STRUCTURES.zh-CN.md) · [Setup](GUIDE.md)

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

Core applies publication rules before the embedded `plugins/content` helper runs. The helper separates documentation from blog indexes, creates missing category overviews, and sorts articles and updates together. It stores the collections in `site.extra.explo`, reuses Core's post pagination routes and supplies any additional batches as page tasks. Its `afterDeploy` hook removes those extra tasks from the page list before the search and SEO plugins run.

`lib/collections.cjs` supplies grouping and sorting for both the plugin and the template fallback. On Core builds without embedded plugins, `lib/view.cjs` assigns updates to post batches by date and links only explicit overviews. It builds navigation from the collections and configured destinations. `partial/shell.ejs` composes the rail, dialogs and a replaceable `main` region. The feed, archive and reader have separate partials. `lib/colors.cjs` resolves page and site colors independently from the scheme and emits static light and dark roles. `lib/tones.js` supplies the same Explo and Material schemes to the build and the browser. Bun bundles fonts and browser modules. SVG artwork and notices live under `assets/`.

`lib/covers.cjs` supplies one cover URL for the feed, article header and sharing metadata. It uses the public path from Ngwg-files when available. For plugin builds that leave relative paths in front matter, it resolves mirrored assets from the Markdown directory. An index of original and rewritten inline references handles images shared with article bodies. The index is built on demand and scoped to one site build. `lib/srcset.js` applies the site base path to responsive images during rendering and fragment loading.

## Navigation and page lifetime

`src/main.js` initializes preferences, dialogs, search and the rail. `src/navigation.js` derives the persistent panel from the route. A delayed hover check selects the section in a shared sliding panel. Temporary previews overlay the page. The outgoing section stays visible during closing while its controls are inert. Compact screens reuse the rail inside a modal drawer. `src/pjax.js` fetches compatible HTML, synchronizes metadata and panel entries, and replaces the main region. Each mount has an abort signal for observers, listeners and requests. Native links provide a static fallback.

## Color preferences

`src/palette.js` combines reader choices with the settings on each mounted page. PJAX swaps the static color rules with the page. `src/image-colors.js` loads on demand to sample images and compute additional palettes. It scores a local thumbnail with Material Color Utilities. Samples are cached by URL across navigation. A revision check discards stale results after navigation or a preference change.

## Incremental content

`partial/cards.ejs` renders each batch once. The plugin saves continuation fragments as `/page/N/cards.html` alongside complete pages for script-free navigation. `src/feed.js` observes the end of the feed and fetches the fragment or full page selected by `data-next`. Landscape assigns the next card to the shortest row. Portrait uses intrinsic card heights in a grid. History stores the batch, scroll position, filters, order and view. Restoration waits for the required batches. `src/reader.js` fetches groups of up to four article fragments in order before enhancing code, tabs, diagrams, images and headings. The reader moves Markdown tab contents into `@m3e/web` secondary tab panels and synchronizes matching group and tab IDs. Both loaders use the status and retry controls in `src/ui.js`.

`src/search.js` reads `assets/explo-catalog.json` or the archive catalog in template-only builds. It merges optional Ngwg-ext-search text by URL, keeping the theme's visibility rules and content labels.

## Demo build

`demo/package.json` and `demo/bun.lock` pin Ngwg Core and CLI from GitHub. `demo/build.ts` accepts a local `NGWG_CORE` checkout and passes the CLI plugin installer to Core. Both preview and static builds use the checked-out theme and share the four plugins pinned in `demo/ngwg.lock` and cached in `demo/.ngwg/plugins/`. The development server writes to a temporary directory outside the watched theme tree. Static builds write to `demo/public/`.
