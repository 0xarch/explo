---
title: Appearance
group: Customization
order: 3
---
Open the palette near the foot of the navigation rail to choose a color or reading size. On a phone, open the menu first. The panel appears beside the button in landscape and in the center of the screen in portrait.

## Choose defaults

Place these options under `theme.explo` in the site's configuration.

```yaml
appearance:
  mode: system
  palette: forest
hero:
  title: Trail notes
  description: A guide to the hills around town
```

## Choose artwork

Put a wide image in `source/images/` and set `hero.image` to its site path. Keep the subject near the center so it survives a narrower crop. The artwork sits beside the headline on large screens and below it on phones.

## Keep preferences

Select the moon for dark mode or the sun for light mode. The browser remembers the override on this device. Switching back to the system color restores automatic updates. A system change, such as a scheduled switch at sunset, also clears the override.
