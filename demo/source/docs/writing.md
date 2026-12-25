---
title: Writing content
categories: [Essentials, Reference]
order: 2
---
A site can contain chapters, articles and short updates. Give each page a title. Ngwg-files splits long articles and chapters into fragments for the reader. Set `no_segment: true` in front matter to keep one page whole. Use level-two and level-three headings for sections that readers can link to directly.

## Organize chapters

Save chapters under `source/docs/`. List one or more `categories` and assign each chapter a numeric `order`. A chapter appears in each selected section, with one position in the reading sequence. Chapters without a category appear under Uncategorized. Documentation ignores `tags`.

```yaml
---
title: Choosing a trail
categories: [Planning, Reference]
order: 2
---
```

The embedded content plugin creates a category overview for each section. To choose the address and add an introduction, create a Markdown page such as `source/docs/topics/planning.md`. Public chapters follow the introduction.

```yaml
---
layout: doc-category
title: Plan a walk
category: Planning
---
```

## Publish an article

Save a post as `source/_posts/2026-04-15-first-walk.md`. Ngwg reads the date from the filename and publishes the article at `/posts/first-walk/`.

| Field | Purpose |
| --- | --- |
| `description` | Summary in the feed |
| `cover` | Optional image path or URL |
| `categories` | Collections in the navigation rail and filters on the blog page |
| `tags` | Topic links shared by related articles |
| `pinned` | Places an item at the start of the feed |

## Share an update

Create `source/updates/index.md` with `title: Updates` and `layout: updates`. Save each update beside it with a `title`, a `date` and an optional `location`. The home feed combines updates and posts in date order. Select Updates to show only short updates.

## Browse the feed

In landscape, scroll sideways or turn the mouse wheel over the cards. At either end the wheel scrolls the page. In portrait, scroll down to load more. Choose Newest first or Oldest first to sort the full feed. The arrow controls move the landscape feed. List view follows the page vertically in either orientation. Open an article and use Back to return to the same position.

## Choose destinations

The archive groups posts by year. Categories and tags open filtered collections. Use the arrow beside a topic to expand its full list of articles. A public `source/about/index.md` adds an About link. A page with `layout: blog` lists every article. Select a category chip to filter that list and select it again to clear the filter.

To choose the order of the rail and include a custom menu, add this under `theme.explo` in `ngwg.yaml`.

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
