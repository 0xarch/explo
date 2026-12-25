---
title: Appearance
categories: Customization
order: 3
---
Open the palette near the foot of the navigation rail to choose a color or reading size. On a phone, open the menu first. The panel appears beside the button in landscape and in the center of the screen in portrait.

## Choose defaults

Place these options under `theme.explo` in the site's configuration.

```yaml
appearance:
  mode: system
  color: auto
  scheme: Explo
hero:
  title: Trail notes
  description: A guide to the hills around town
  action:
    enabled: true
    icon: map-outline
    text: Browse trail notes
    url: /archives/
    color: tertiary-container
```

## Choose the color source

`color: auto` samples the article cover when reading a post and uses the homepage artwork elsewhere. `color: hero` always follows the homepage artwork. For a fixed color, choose `iris`, `ocean`, `forest`, `rose`, `amber` or a quoted value such as `"#006c51"`. The default is `iris`.

The browser samples the artwork locally. If a cover cannot be sampled, the theme tries the hero and then Iris. Images hosted elsewhere need CORS permission for sampling.

## Choose a scheme

The scheme turns one source color into light and dark roles. Explo keeps the background close to gray. Try Vibrant for a stronger accent or Rainbow for neutral surfaces. The other Material options are TonalSpot, Expressive, FruitSalad, Neutral, Monochrome, Content and Fidelity.

To override the site settings for one page, put either field in its Markdown front matter. The [article about shape and color](/posts/expressive/) uses these settings.

```yaml
---
cover: ./images/shapes.svg
appearance:
  color: auto
  scheme: Vibrant
---
```

The eyedropper follows the hero. Auto follows the article cover when available. Custom opens the color picker. Expand Color scheme to try other schemes with the same source. Manual choices take priority until you select Reset colors, which restores the page defaults and leaves reading size and brightness alone.

## Choose the homepage button

Link to any site path, web address or page anchor. A blank `url` opens the first chapter. Sites without chapters can supply a destination directly. Set `enabled: false` to hide the button, `icon: ""` to omit the symbol or `text: ""` for the translated label.

The default `outline` matches the adjacent counters. Choose `surface`, `primary`, `secondary` or `tertiary` for a filled button. For a softer accent, use `primary-container`, `secondary-container` or `tertiary-container`.

## Choose artwork

The [example post](/posts/expressive/) lives in `source/_posts/` and uses `source/_posts/images/shapes.svg`. A relative cover path starts in the Markdown file's directory. The feed card and article header use the same image, even with a custom permalink. For a site path, use a leading slash, as in `/images/lake.webp`.

Put a wide image in `source/images/` and set `hero.image` to its site path. Keep the subject near the center so it survives a narrower crop. The artwork sits beside the headline on large screens and below it on phones.

## Keep preferences

Select the moon for dark mode or the sun for light mode. The browser remembers the override on this device. Switching back to the system color restores automatic updates. A system change, such as a scheduled switch at sunset, also clears the override.
