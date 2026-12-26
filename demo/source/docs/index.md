---
title: Getting started
categories: Essentials
order: 1
---

Explo lets you publish documentation, a blog and short updates from one Ngwg site. This guide is part of the example site. Its Markdown files live in `demo/source/docs/`.

## Preview the example

Install Bun, Git and Fish. The first run downloads Ngwg and its plugins from GitHub and package dependencies from npm.

```sh
git clone https://github.com/0xarch/explo.git
cd explo
bun install --frozen-lockfile
bun run dev
```

Visit `http://127.0.0.1:4610/`. Edit a chapter and save it to see the preview update. Press Ctrl+C to stop the server.

## Connect an existing site

Use Ngwg Core with `ctx.theme`, `ctx.translations` and plugin deployment tasks, Ngwg-files with `page.htmlSegments`, and Ngwg-feature. The example pins Core in `demo/package.json` and files in `demo/ngwg.lock`. Set the active theme and its repository in your site's `ngwg.yaml`. Review `plugins/content` before enabling trust. Core uses this permission to load the bundled content plugin and grant custom event access.

```yaml
theme:
  explo:
    trusted: true
themes:
  explo: https://github.com/0xarch/explo.git
```

Run `ngwg install` in the site directory, then `ngwg dev`. Create `source/docs/index.md` to add a Docs destination. Add dated Markdown files under `source/_posts/` to populate the blog.

## Publish the site

Set `url` to your public origin and `baseurl` to the deployment path. Run `ngwg build` and upload the contents of `public/` to your static host. For this example, edit `demo/ngwg.yaml` and run `bun run build` from the theme directory. The example writes to `demo/public/`.
