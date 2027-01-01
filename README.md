# benpearson.dev

Hugo source for `benpearson.dev`.

## Content Workflow

Write posts directly as Hugo page bundles:

```text
content/writing/my-post-slug/
|-- index.md
|-- hero.webp
`-- screenshot.webp
```

Use this frontmatter contract:

```yaml
---
title: "Readable Public Title"
slug: my-post-slug
content_type: post # post, lab, or thought
summary: "Short summary for listings."
date: 2026-05-25
draft: true
tags:
  - example
---
```

Use `post` for polished articles, `lab` for experiments and implementation notes, and `thought` for standalone ideas or observations that do not need a project or code behind them. Keep generated or experimental posts as `draft: true`. To publish a post, remove `draft: true` or set it to `false`, then commit and push.

### Preview drafts on the local network

Use the machine's current LAN IPv4 address so links and live reload work from other devices. On Linux with a default LAN route:

```bash
LAN_IP=$(ip -4 route get 1.1.1.1 | awk '{for (i=1;i<NF;i++) if ($i=="src") print $(i+1)}')
hugo server -D --bind 0.0.0.0 --port 1313 --baseURL "http://${LAN_IP}:1313/"
```

If the default route uses a VPN, set `LAN_IP` to the Ethernet or Wi-Fi address instead. Open `http://<LAN_IP>:1313/` on the other device.

### Post Drawings

The sidebar (a slim bar on phones) draws whichever post you've scrolled to in 144
dots. New posts need nothing extra: by default it shows the first letter of the
title. For a drawing, save a `dots.svg` next to the post's `index.md`.

Make one at `/dot-maker/` on the draft preview server, which also has a prompt for
asking a coding agent. That page is a draft, so production builds skip it. Every
`<path>` in the file is used; other shapes are ignored.

### Projects

Each thing on the Projects page is a folder in `content/projects/`. To add one, create
`content/projects/my-project/index.md` and put a 1280×800 `cover.webp` next to it:

```yaml
---
title: "My Project"
date: 2027-01-31
kind_label: Game
summary: "One or two sentences about what it does."
live: "https://my-project.benpearson.dev/" # leave out if there's nothing to open
live_label: "Open it"                       # optional, defaults to "Play it"
code: "https://github.com/hoombar/my-project" # only if the repository is public
post: my-post-slug                          # optional, links to the article
---
```

Include `live`, `code` or both. Projects are listed newest first; `featured: true` puts one
at the top. Optional `cover_note` or `cover_credit` adds a small line under the picture.
The sidebar drawing comes from a `dots.svg` in the same folder, then from the linked
post's drawing, then from the first letter of the title. Projects don't get pages of their own.

### Images And Other Post Media

Store post media in the same page bundle as `index.md`. Commit those files with the post so Cloudflare Pages has them during the Hugo build.

Reference media with relative Markdown paths:

```markdown
![Home Assistant dashboard](dashboard.webp)
```

Prefer optimized `.webp` files for screenshots and photos. Keep original, uncompressed assets outside this repo.

### Mermaid Diagrams

Use standard fenced Mermaid blocks:

````markdown
```mermaid
flowchart TD
  A[Draft] --> B[Publish]
```
````

Hugo renders these as Mermaid diagrams and loads Mermaid only on pages that include a Mermaid block.

### Sharing Article Sections

Article headings have a `#` link next to them. Click it to navigate to the
section and share the resulting URL, or right-click it and copy the link address.
Links use Hugo's heading IDs, including explicit Markdown IDs such as
`## My Section {#my-section}`. Existing section URLs remain unchanged.

### Writing Search

The Writing page filters articles as you type, searching titles, summaries, tags,
and full article text. Matching is case-insensitive, and every space-separated
keyword must appear somewhere in the article's search text. Use **Clear search**
to restore the complete list.

Search runs entirely in the browser, with no external search service. Hugo
includes search text only for pages included in the build; production builds
exclude drafts. With JavaScript disabled, the full writing list remains available
and search controls stay hidden.

## Development

Run tests:

```bash
npm test
```

Build the Hugo site:

```bash
hugo --minify
```

Hugo is not vendored. Install it locally or let Cloudflare Pages provide it during builds.

## Cloudflare Pages

### Monster Hotel

The standalone game at `/monster-hotel/` is a built copy of
[monster-hotel-bubble-trouble](https://github.com/hoombar/monster-hotel-bubble-trouble),
stored in `static/monster-hotel/`. It is intentionally not listed in site navigation.
Hugo copies it into the published site without applying the blog layout.

To release an update, run `npm ci` and then `npm run publish:site` in the game
checkout, with both repositories alongside one another. The command builds for
`/monster-hotel/` and replaces only this static game folder. Review and commit
the generated changes here, then push to deploy through the usual site pipeline.
Edit game source in its own repository, not in the generated files here.

### Build Settings

Suggested build settings:

- Build command: `hugo --minify`
- Build output directory: `public`
- Environment variable: `HUGO_VERSION=0.147.5`
- Production branch: `main`
