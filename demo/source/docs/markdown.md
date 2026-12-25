---
title: Markdown examples
categories: Reference
order: 4
tex: true
---
Ngwg-files renders Markdown at build time. Explo adds controls for code, tabs and diagrams.

## Tabs

::: tabs
@tab:active Preview
```sh
bun run dev
```
@tab Build
```sh
bun run build
```
:::

## Diagrams

```mermaid
flowchart LR
  A[Markdown] --> B[Ngwg]
  B --> C[Static site]
```

## Math

Enable `tex: true` in front matter for mathematical notation.

$$
\sum_{k=1}^{n} k = \frac{n(n+1)}{2}
$$

## Callouts

> [!NOTE]
> Use a note for details that help readers understand a step.

> [!WARNING]
> Check the destination before replacing a published site.
