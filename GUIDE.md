# Publishing with Explo

[简体中文](GUIDE.zh-CN.md) / [README](README.md) / [Architecture](STRUCTURES.md)

## Run the example site

Install Git, Fish and Bun. The example was tested with Bun 1.4.5. Allow access to GitHub and npm on the first run.

```sh
git clone https://github.com/0xarch/explo.git
cd explo
bun install --frozen-lockfile
bun run dev
```

Open [the preview](http://127.0.0.1:4610/) and edit the Markdown in `demo/source/` or the theme files in this checkout.
Press Ctrl+C to stop the server.
Run `bun run build` to write the static site to `demo/public/`.

## Connect an existing site

Use [Ngwg CLI](https://github.com/Ngwgers/Ngwg-cli) ≥ 0.3.0 with the default `files` and `feature` plugins. Core must expose `ctx.theme` and `ctx.translations`, and Ngwg-files must supply `page.htmlSegments`. See [the demo dependencies](demo/package.json) and [plugin lock](demo/ngwg.lock) for tested revisions. Merge the following settings into your site's `ngwg.yaml`. Select the theme in `theme` and declare its source in `themes`. See [theme.yaml](theme.yaml) for all defaults. The interface supports `en_US` and `zh_CN`.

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

Set `cover` or `image` in post front matter to display the image on the feed card and in the article header.

Relative paths start in the Markdown file's directory. For `source/_posts/trips/lake.md`, `cover: lake.jpg` refers to `source/_posts/trips/lake.jpg` and `cover: ../images/lake.svg` refers to `source/_posts/images/lake.svg`. Keep local files inside `source_dir`. A leading slash selects a site path such as `/images/lake.jpg`. Explo applies `baseurl` to local URLs. Absolute HTTPS URLs also work. See the [example post](demo/source/_posts/2026-06-18-expressive.md).

`hidden: true` keeps a page reachable by URL and excludes it from public listings, navigation and the Explo search dialog. Use `disable_adjacent: true` to hide neighbor links.

Direct links and refreshes load the complete article, including when JavaScript is disabled. During PJAX navigation, Ngwg-files can split long articles and chapters at block boundaries. `plugins.files.option.segment_threshold` sets the minimum HTML length and `plugins.files.option.chunk_size` sets the target fragment length. The defaults are 8000 and 4000 characters. A negative chunk size disables segmentation across the site. Use `no_segment: true` in front matter to keep a single page whole during PJAX visits.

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

## Page transitions

PJAX is enabled by default. Use Ngwg Core and Ngwg-files with support for `render_variants` and output reservations. The example pins compatible revisions in `demo/package.json` and `demo/ngwg.lock`.

```yaml
pjax: true
```

Deploy the entire output directory, including `pjax.html`, `seg/` and feed batches. A visit to `/posts/example/` from another page fetches `/posts/example/pjax.html` and keeps the public address in the browser, history and shared links. Missing or invalid variants fall back to a full page load.

External links, downloads, in-page anchors and links with `data-no-pjax` use native navigation. Pages with executable body scripts load in full. Set `pjax: false` to use full page loads throughout the site and omit PJAX variants and article fragments. Feed batches remain available.

## Appearance and navigation transitions

The moon switches to dark mode and the sun switches to light mode. Matching the system restores automatic mode. A system appearance change also clears the override. Set `appearance.mode` to `system`, `light` or `dark` for the initial visit.

`<color>` represents an MD3 color role, such as `primary`, `primary_container`, `secondary`, `secondary_container`, `tertiary`, `tertiary_container`, `surface` or `outline`.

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
| `auto` | On a post, sample `cover` or `image`. Use the homepage hero when the cover is absent or unusable. Other pages use the hero |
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

### Page settings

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

### Homepage

Set `hero.title`, `hero.description` and `hero.image` to override the heading, description and artwork. Keep the subject near the center for responsive cropping. Set `github`, `announcement` and `footer` for repository, notice and footer text. Set `docs.edit` to the source directory's editor URL ending in a slash.

Configure the homepage action under `theme.explo`. This example opens the archive, including on a site with no documentation.

```yaml
hero:
  action:
    enabled: true
    icon: calendar-month-outline
    text: Browse the archive
    url: /archives/
    color: <color>
```

- `enabled: false` hides this button and leaves the article and update counts in place.
- `url` accepts a site path, an HTTP or HTTPS URL, or a fragment such as `"#feed"`. A blank URL selects the first public chapter. With neither a URL nor a chapter, the button is hidden.
- Empty `text` uses the translated “Get started” label. `icon` defaults to `auto-stories-outline`. Set it to `""` to omit the Material Symbol.

### Post highlighting

Set `tint: <color>` in front matter to highlight a post on the homepage with the corresponding color.

Global settings:

```yaml
highlight:
  type: all # type: post | type : update
  tint:
    - <color>
    - ...
```

- `highlight.type` selects the types of cards to highlight.
- `highlight.tint` assigns colors in array order to cards filtered by `highlight.type`.

## Search and publishing

Ctrl+K or Cmd+K opens search. The content plugin supplies `assets/explo-catalog.json` with public titles, content types, tags, categories, descriptions and up to about 1800 characters of text per entry. Set `theme.explo.search.enabled: false` to omit the dialog and catalog.

Explo recommends three optional plugins. To enable a plugin, add its entry under `plugins` in the site's `ngwg.yaml` and run `ngwg install` followed by `ngwg build`.

```yaml
plugins:
  seo: {}
  search: {}
  license: {}
```

- `seo` supplies page metadata, feeds and the sitemap according to its options.
- `search` adds body text for matching public URLs, covering posts, chapters and updates.
- `license` supplies full license names and reference links for SPDX identifiers and expressions.

### Article licenses

Set `theme.explo.license` in `ngwg.yaml` to display a license card below each post. Leave it empty to omit the card. Chapters, updates and standalone pages do not inherit the post license.

```yaml
theme:
  explo:
    license: CC-BY-4.0
```

A post's `license` field in front matter overrides the site setting. Use `license: false` to hide the card for that post.

- `license: UNLICENSED` displays the declaration and a localized notice that the author reserves all rights and grants no license. This works without the `license` plugin.
- `license: Unlicense` identifies The Unlicense. Use this spelling only when publishing under those terms.
- `license: "MIT OR Apache-2.0"` displays the full expression. The card preserves `AND`, `OR` and `WITH`. The optional `license` plugin adds names and available links for recognized SPDX licenses and exceptions.

For custom terms, use a name and an optional URL in either location. This form works independently of the plugin.

```yaml
license:
  name: Site reuse policy
  url: /terms/
```

### Giscus comments

Enable GitHub Discussions on a public repository and install the Giscus app. Choose the repository, category and display settings on [giscus.app](https://giscus.app/). Copy the entire generated `<script>…</script>` into `ngwg.yaml` under `theme.explo.comments.giscus`. Keep every line of the script indented under `giscus: |`. Use your generated script in place of the example below.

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
                data-lang="en"
                data-loading="lazy"
                crossorigin="anonymous"
                async>
        </script>
```

Explo reads the Giscus options at build time and mounts the official widget automatically on direct visits and PJAX navigation. With `data-loading="lazy"`, the browser loads the discussion as the reader approaches it. Choose `data-loading="eager"` to request it when the page opens.

Leave `giscus` empty to disable comments site-wide. Set `comments: false` in a page's front matter to disable comments on that page.

### Deployment

Before publishing, update the title, description, language, GitHub link and `url` in `demo/ngwg.yaml`.
Set `url` to the public origin and `baseurl` to the deployment path, such as `/` or `/guide/`.
Ngwg-files applies the deployment prefix to root-relative URLs in the rendered Markdown body. Run `bun run build` and upload all of `demo/public/`, preserving the directory structure and enabling directory indexes.
Use `404.html` for errors and open the site over HTTP or HTTPS.

## License

This theme is licensed under the [Anthropic Open Source License](./LICENSE).

Explo includes original SVG artwork. Notices for Google Sans Flex, Material Symbols, Lit and @m3e/web ship under `assets/licenses/`.
