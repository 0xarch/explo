# Explo architecture

[简体中文](STRUCTURES.zh-CN.md) · [Setup](GUIDE.md)

Explo renders a static Ngwg 0.3 site. Each route has an HTML file. The demo in `demo/` supplies its own configuration and Markdown.

```mermaid
flowchart LR
  A[Markdown and configuration] --> B[Ngwg Core]
  B --> C[Ngwg-files and Ngwg-feature]
  C --> D[View model and EJS partials]
  E[HCT roles and translations] --> D
  D --> F[Static HTML and feed batches]
  G[CSS and browser modules] --> H[Bun asset build]
  H --> I[Static assets]
  B --> J[Optional SEO files and search index]
```

## Rendering

Core builds post slices, archives, categories and tags. `lib/view.cjs` assigns each update to one slice using neighboring article dates. It builds the navigation from available collections and the configured destinations. `partial/shell.ejs` composes the rail, dialogs and a replaceable `main` region. The feed, archive and reader have separate partials. `lib/colors.cjs` resolves page and site colors independently from the scheme and emits static light and dark roles. `lib/tones.js` supplies the same Explo and Material schemes to the build and the browser. Bun bundles fonts and browser modules. SVG artwork and notices live under `assets/`.

`lib/covers.cjs` supplies one cover URL for the feed, article header and sharing metadata. It uses the public path from Ngwg-files when available. For plugin builds that leave relative paths in front matter, it resolves mirrored assets from the Markdown directory. An index of original and rewritten inline references handles images shared with article bodies. The index is built on demand and scoped to one site build. `lib/srcset.js` applies the site base path to responsive images during rendering and fragment loading.

## Navigation and page lifetime

`src/main.js` initializes preferences, dialogs, search and the rail. `src/navigation.js` derives the persistent panel from the route. A delayed hover check selects the section in a shared sliding panel. Temporary previews overlay the page. The outgoing section stays visible during closing while its controls are inert. Compact screens reuse the rail inside a modal drawer. `src/pjax.js` fetches compatible HTML, synchronizes metadata and panel entries, and replaces the main region. Each mount has an abort signal for observers, listeners and requests. Native links provide a static fallback.

## Color preferences

`src/palette.js` combines reader choices with the settings on each mounted page. PJAX swaps the static color rules with the page. `src/image-colors.js` loads on demand to sample images and compute additional palettes. It scores a local thumbnail with Material Color Utilities. Samples are cached by URL across navigation. A revision check discards stale results after navigation or a preference change.

## Incremental content

`src/feed.js` observes the end of the feed and appends cards from successive Ngwg index files. Landscape assigns the next card to the shortest row. Portrait uses intrinsic card heights in a grid. History stores the batch, scroll position, filters, order and view. Restoration waits for the required batches. `src/reader.js` fetches groups of up to four article fragments in order before enhancing code, tabs, diagrams, images and headings. The reader moves Markdown tab contents into `@m3e/web` secondary tab panels and synchronizes matching group and tab IDs. Both loaders use the status and retry controls in `src/ui.js`.

`src/search.js` reads the archive catalog and optionally adds text from Ngwg-ext-search.

## Demo build

`demo/package.json` and `demo/bun.lock` pin Ngwg Core and CLI from GitHub. `demo/build.ts` passes the CLI plugin installer to Core. Both preview and static builds use the checked-out theme and share the four plugins pinned in `demo/ngwg.lock` and cached in `demo/.ngwg/plugins/`. The development server writes to a temporary directory outside the watched theme tree. Static builds write to `demo/public/`.
