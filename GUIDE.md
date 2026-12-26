# Publishing with Explo

[简体中文](GUIDE.zh-CN.md) · [Overview](README.md) · [Architecture](STRUCTURES.md)

## Run the example site

Install Git, Fish and Bun. The example was tested with Bun 1.4.5. Allow access to GitHub and npm on the first run.

```sh
git clone https://github.com/0xarch/explo.git
cd explo
bun install --frozen-lockfile
bun run dev
```

Open [the preview](http://127.0.0.1:4610/) and edit the Markdown in `demo/source/` or the theme files in this checkout. Press Ctrl+C to stop the server. Run `bun run build` to write the static site to `demo/public/`.

The example points `themes.explo` at the repository root. Bun installs Ngwg Core and CLI from `demo/package.json` and `demo/bun.lock`. The CLI downloads the four plugins pinned in `demo/ngwg.lock` to `demo/.ngwg/plugins/`.

The demo uses its pinned Core by default. To test a local Core checkout, set `NGWG_CORE` to its directory when running `bun run build` or `bun run dev`. The demo plugin lockfile still applies.

## Connect an existing site

Use [Ngwg CLI](https://github.com/Ngwgers/Ngwg-cli) 0.3.x with the default `files` and `feature` plugins. Merge the following settings into your site's `ngwg.yaml`. Select the theme in `theme` and declare its source in `themes`. See [theme.yaml](theme.yaml) for all defaults. The interface supports `en_US` and `zh_CN`.

```yaml
language: en_US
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

Explo requires `theme.explo.trusted: true`. Review the [bundled content plugin](plugins/content/index.js) before trusting the theme. Trust allows its build code to run with custom event permissions. Core loads `explo-content` from the theme before site plugins. Do not declare it under the site's `plugins`.

Use Ngwg Core with helper deployment tasks and Ngwg-files with page segmentation and published URL helpers. Check the Core revision in [demo/package.json](demo/package.json) and the files revision in [demo/ngwg.lock](demo/ngwg.lock). Several builds report version `0.3.0`.

Run `ngwg install` in the site directory to fetch components. Use `ngwg dev` to preview and `ngwg build` to generate the site in `public/` by default. To pin the theme and plugins, run `ngwg lock` and commit the site's `ngwg.lock`.

## Organize content

| Source | Purpose |
| --- | --- |
| `source/docs/index.md` and `source/docs/*.md` | Chapters grouped by `categories` and sorted by numeric `order`. Use `layout: doc` elsewhere |
| `source/_posts/2026-06-01-note.md` | Article with optional `title`, `description`, `date`, `updated`, `author`, `cover`, `tags`, `categories` and `pinned` |
| `source/blog/index.md` | Use `layout: blog` for a list of all posts. Without it, the post count opens the archive |
| `source/updates/index.md` | Set `layout: updates` and `title: Updates`. The title also labels the navigation link |
| `source/about/index.md` | A public About page joins the default navigation |
| `source/images/` | Use paths such as `/images/name.webp` for covers and banners |

The Docs menu groups chapters by category. Use `categories: [Getting started, Reference]` to list a chapter in both sections, or `category: Reference` for a single category. Chapters without a category appear under Uncategorized. Each chapter has one position on the homepage, in search and in the previous/next sequence. The reader and search catalog ignore document `tags` and use categories for topic metadata.

The content plugin creates an overview for each documentation category under `docs.path`, for example `/docs/topics/reference/`. If a slug is taken, the plugin appends a numeric suffix. A published `doc-category` page takes precedence for its category. To customize the address, title or introduction, create a Markdown page. For example, save the following as `source/docs/topics/start.md`. The path sets the address. The template lists public chapters in `order` below the introduction and excludes the overview from chapter counts. Omit `category` for an Uncategorized overview.

```markdown
---
layout: doc-category
title: Getting started guide
category: Getting started
---
Start with installation and configuration.
```

The Docs menu and category chips link to the overview. Without a published route, the chip is plain text. Blog categories with the same names stay separate. The content plugin moves `_posts/` chapters into the page collection before routing and feed generation. They retain their permalinks and stay out of blog counts, tags, categories, adjacent posts, RSS and Atom.

The home feed combines posts and short updates. The Updates filter shows only updates. The directory containing the `layout: updates` index determines the section URL.

Save each update alongside the section index. For example, use `source/updates/2026-06-16-lake.md` for this entry.

```markdown
---
title: Before the wind picked up
date: 2026-06-16 17:20
location: North shore
---
Just one sail left on the water. I drew the distant ridgeline on the back of a train ticket.
```

Reserve `/`, `/page/` and `/archives/` for the generator. `per_page` sets the batch size for the combined feed, including sites with only updates. Pinned entries come first, followed by date order. Equal timestamps place articles before updates. Every entry remains reachable. In landscape, swipe sideways, use the arrows or turn the mouse wheel over the cards. The wheel scrolls the page again at either end of the feed. In portrait, scroll down. List view always follows the page vertically. More items load near the end without changing the homepage URL. Use the connected buttons to choose posts, updates or both and sort by date. These choices apply across the feed and fetch remaining batches as needed. Browse categories from the rail. The blog page also has category chips. Select a chip again to clear the filter. Back restores the selection, layout and scroll position. A Load more link works without JavaScript.

Set `cover` in post front matter to use the same artwork on the feed card and in the article header. `image` is the fallback. Wide screens place the cover beside the date, title and description. Narrow screens stack the two panels. Posts without a cover use a compact heading.

Relative paths start in the Markdown file's directory. For `source/_posts/trips/lake.md`, `cover: lake.jpg` refers to `source/_posts/trips/lake.jpg` and `cover: ../images/lake.svg` refers to `source/_posts/images/lake.svg`. Keep local files inside `source_dir`. A leading slash selects a site path such as `/images/lake.jpg`. Explo applies `baseurl` to local URLs. Absolute HTTPS URLs also work. See the [example post](demo/source/_posts/2026-06-18-expressive.md).

`hidden: true` keeps a page reachable by URL and excludes it from public listings, navigation and the Explo search dialog. Use `disable_adjacent: true` to hide neighbor links.

Ngwg-files splits long posts, chapters and regular pages at block boundaries. Set `plugins.files.option.segment_threshold` to choose the minimum HTML length and `plugins.files.option.chunk_size` to set the target fragment length. The defaults are 8000 and 4000 characters. A negative chunk size disables segmentation across the site. Set `no_segment: true` in front matter to keep one page whole. Readers without JavaScript receive the full text.

Level two and three headings form the outline. The reader supports code copying, image zoom, synchronized secondary tabs, alerts, Mermaid and math. Use the arrow keys to move between tabs and Enter or Space to select one. Use `tex: true` for math. See the [Markdown examples](demo/source/docs/markdown.md). Copying requires clipboard access.

## Configure the rail

An empty `navigation` array selects Home, Docs, Archive, Categories, Tags, Updates and About, omitting destinations with no content. Supply a list to choose and order built-in destinations and custom menus. `links` appends more custom items. With over seven destinations, the seventh and subsequent items appear under More. Place this example under `theme.explo`.

```yaml
navigation:
  - home
  - docs
  - archive
  - categories
  - tags
  - updates
  - name: Explore
    icon: explore-outline
    children:
      - { name: About, url: /about/ }
      - { name: Ngwg, url: https://github.com/Ngwgers }
```

Each custom entry accepts `name`, `url` and an optional Material Symbols `icon`. A parent with `children` can omit `url`. When supplied, the parent's link appears first in the submenu. Use site paths starting with `/` or full HTTP or HTTPS URLs.

- Rest the pointer on a section for 200 milliseconds to preview it. Move into the panel to explore its links. Moving away restores the active section. The shared panel slides in and out over 300 milliseconds. At 1200 pixels and above, the current section stays beside the page. Between 840 and 1199 pixels, panels overlay content. Use Right Arrow to enter a panel and Left Arrow or Escape to return. Below 840 pixels, open the drawer from the top left. The back arrow or Escape returns to the parent menu. Tap the scrim to close.
- The archive opens the current article's year, otherwise the current year or the latest available year. Expanding a year, category or tag reveals every public article in that group. Select a category or tag name to open its collection page.
- The feed and article fragments share a loading indicator after 200 milliseconds. Reduced motion uses text. Failed requests can be retried in place. Navigating away cancels outstanding requests.

## Appearance and transitions

The moon switches to dark mode and the sun switches to light mode. Matching the system restores automatic mode. A system appearance change also clears the override. Set `appearance.mode` to `system`, `light` or `dark` for the initial visit.

### Choose a color and a scheme

`appearance.color` supplies the source color. `appearance.scheme` turns it into light and dark colors for text, surfaces, buttons and other controls. For example, place this under `theme.explo` in `ngwg.yaml` to follow the artwork across the site.

```yaml
appearance:
  color: auto
  scheme: Explo
hero:
  image: /images/inlet.webp
```

| `color` | Source |
| --- | --- |
| `auto` | On a post, sample `cover` or its `image` alias. Use the homepage hero when the cover is absent or unusable. Other pages use the hero |
| `hero` | Use `hero.image` on every page, including posts with covers. An empty `hero.image` uses the bundled landscape |
| `"#006c51"` or `"#063"` | A fixed color. Quote the value so YAML preserves `#` |
| `iris` (default), `ocean`, `forest`, `rose`, `amber` | Presets based on `#625886`, `#005eb9`, `#006c51`, `#ab295c` and `#925000`, respectively |

The browser samples a thumbnail locally. Cross-origin images need CORS permission for pixel access. Images that fail to load or have no suitable color are skipped. Image modes use `iris` while waiting for a sample, when both images fail or when JavaScript is disabled. A source color guides the palette, so the rendered primary color can differ from the source.

| `scheme` | Effect |
| --- | --- |
| `Explo` (default) | Preserves the source hue for primary actions, keeps surfaces close to gray and shifts the tertiary hue by 60° |
| `TonalSpot` | Moderate accents with softly tinted surfaces |
| `Expressive` | Moves the primary hue away from the source and varies the accent hues |
| `Vibrant` | High-chroma primary colors |
| `Rainbow` | Colorful accents on neutral surfaces |
| `FruitSalad` | Shifts the primary and secondary hues and keeps the source hue for tertiary accents |
| `Neutral` | Restrained chroma throughout the palette |
| `Monochrome` | Grayscale colors |
| `Content` | Keeps the primary container close to the source and uses a neighboring hue for the tertiary color |
| `Fidelity` | Keeps the primary container close to the source and uses a complementary tertiary color |

The nine Material schemes use Material Color Utilities at standard contrast. Scheme names ignore case, spaces, hyphens and underscores. For example, `tonal-spot` selects `TonalSpot`.

### Page settings and reader choices

Set either field in Markdown front matter. An omitted or invalid field inherits its site setting. This post uses its cover with `Vibrant`.

```markdown
---
title: Evening light
cover: /images/sunset.webp
appearance:
  color: auto
  scheme: Vibrant
---
```

The appearance panel opens beside its button in landscape and at the center in portrait. Choose a swatch, the eyedropper for the hero, Auto for cover-first sampling or Custom for a specific color. Expand Color scheme to change the scheme independently. Each manual choice takes priority over the page and site settings and persists on this device. Reset colors clears both choices and restores the current page settings. Reading size and light or dark mode are separate preferences.

### Homepage and navigation

Set `hero.title`, `hero.description` and `hero.image` to override the heading, description and artwork. Keep the subject near the center for responsive cropping. Set `github`, `announcement` and `footer` for repository, notice and footer text. Set `docs.edit` to the source directory's editor URL ending in a slash.

Configure the homepage action under `theme.explo`. This example opens the archive, including on a site with no documentation.

```yaml
hero:
  action:
    enabled: true
    icon: calendar-month-outline
    text: Browse the archive
    url: /archives/
    color: secondary-container
```

- `enabled: false` hides this button and leaves the article and update counts in place.
- `url` accepts a site path, an HTTP or HTTPS URL, or a fragment such as `"#feed"`. A blank URL selects the first public chapter. With neither a URL nor a chapter, the button is hidden.
- Empty `text` uses the translated “Get started” label. `icon` defaults to `auto-stories-outline`. Set it to `""` to omit the Material Symbol.
- `color` defaults to `outline`. Choose `surface`, `primary`, `secondary`, `tertiary`, `primary-container`, `secondary-container` or `tertiary-container` for a filled background. Each uses a matching text color from the active palette in light and dark modes.

`pjax` defaults to `true`. Internal HTML navigation replaces the main region while retaining navigation and appearance. Supported browsers use View Transitions, with a CSS entrance animation elsewhere. Reduced motion disables both. External links, downloads, in-page anchors and links with `data-no-pjax` use native navigation. Pages with executable article scripts load in full. Set `pjax: false` for integrations that need a fresh document on every visit.

## Search and publishing

Ctrl+K or Cmd+K opens search. The content plugin supplies `assets/explo-catalog.json` with public titles, content types, tags, categories, descriptions and up to about 1800 characters of text per entry. Set `theme.explo.search.enabled: false` to omit the dialog and catalog.

Explo declares two optional plugins. To enable either, add its entry under `plugins` in the site's `ngwg.yaml` and run `ngwg install` followed by `ngwg build`.

```yaml
plugins:
  seo: {}
  search: {}
```

- `seo` supplies page metadata, feeds and the sitemap according to its options.
- `search` adds body text for matching public URLs, including chapters and updates. Set `plugins.search.option.contentLength` to control the indexed text length. Explo reads `plugins.search.option.indexPath` from the plugin. Use `theme.explo.search.index` to override the path. The catalog also works when the index is unavailable.

`plugins.search.option.index_hidden: true` publishes hidden posts and pages in the downloadable JSON index. The Explo dialog only shows entries from the public catalog. `plugins.seo.option.index_hidden: true` includes hidden URLs in the sitemap. Both options default to `false`. Hidden URLs are publicly accessible.

Set `license.name` and `license.url` for posts. Override `license` with a string or object in front matter. To enable Giscus, configure Discussions and Giscus on the repository and fill the public `repo`, `repoId`, `category` and `categoryId` fields under `comments`. Readers initiate the external connection when they load comments. Set `comments: false` to opt out on a page.

Before publishing, update the title, description, language, GitHub link and `url` in `demo/ngwg.yaml`. Set `url` to the public origin and `baseurl` to the deployment path, such as `/` or `/guide/`. Explo prefixes site paths beginning with `/` in Markdown. Run `bun run build` and upload all of `demo/public/` to that path. Serve directory indexes and use `404.html` for errors. Open the site over HTTP or HTTPS.

Explo includes original SVG artwork. Notices for Google Sans Flex, Material Symbols, Lit and @m3e/web ship under `assets/licenses/`.
