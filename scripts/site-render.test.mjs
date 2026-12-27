import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import test from "node:test";
import assert from "node:assert/strict";

const execFileAsync = promisify(execFile);

test("homepage renders m10c-inspired sidebar shell", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "index.html"), "utf8");

  assert.match(html, /class="app-shell"/);
  assert.match(html, /class="site-sidebar"/);
  assert.match(html, /src="\/img\/profile\.jpeg"/);
  assert.match(html, /https:\/\/github\.com\/hoombar/);
  assert.match(html, /https:\/\/www\.linkedin\.com\/in\/ben-pearson-2a320a75\//);
  assert.match(html, /href="\/writing\/index\.xml"/);
  assert.match(html, /data-theme-toggle/);
  assert.doesNotMatch(html, /<select data-theme-toggle>/);
  assert.match(html, /class="social-icon social-icon-github"/);
  assert.match(html, /class="social-icon social-icon-linkedin"/);
  assert.match(html, /class="social-icon social-icon-rss"/);
  assert.match(html, /viewBox="0 0 24 24"/);
  assert.match(html, /Recent Writing/);
});

test("RSS is generated for writing only", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const writingFeed = await readFile(path.join(destination, "writing", "index.xml"), "utf8");
  const writingPage = await readFile(path.join(destination, "writing", "index.html"), "utf8");
  const homepage = await readFile(path.join(destination, "index.html"), "utf8");

  assert.match(writingFeed, /<rss/);
  assert.match(writingFeed, /<title>Writing on Ben Pearson<\/title>/);
  assert.match(writingPage, /<link rel="alternate" type="application\/rss\+xml" href="https:\/\/benpearson\.dev\/writing\/index\.xml" title="Ben Pearson">/);
  assert.doesNotMatch(homepage, /<link rel="alternate" type="application\/rss\+xml"/);
  await assert.rejects(readFile(path.join(destination, "index.xml"), "utf8"), { code: "ENOENT" });
  await assert.rejects(readFile(path.join(destination, "activities", "index.xml"), "utf8"), { code: "ENOENT" });
});

test("legacy feed URLs redirect to writing RSS", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const redirects = await readFile(path.join(destination, "_redirects"), "utf8");

  assert.match(redirects, /^\/index\.xml \/writing\/index\.xml 301$/m);
  assert.match(redirects, /^\/activities\/index\.xml \/writing\/index\.xml 301$/m);
  assert.match(redirects, /^\/tags\/\*\/index\.xml \/writing\/index\.xml 301$/m);
});

test("sidebar keeps activities unlisted", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "index.html"), "utf8");
  const sidebar = html.match(/<aside class="site-sidebar">[\s\S]*?<\/aside>/)?.[0] ?? "";

  assert.doesNotMatch(sidebar, /href="\/activities\/"/);
  assert.doesNotMatch(sidebar, />Activities</);
});

test("homepage does not repeat the sidebar description as an eyebrow", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "index.html"), "utf8");
  const main = html.match(/<main class="app-container">[\s\S]*?<\/main>/)?.[0] ?? "";

  assert.doesNotMatch(main, /class="eyebrow"/);
  assert.doesNotMatch(main, /AI workflows, home automation, and useful experiments/);
});

test("theme toggle renders in the content pane", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "index.html"), "utf8");
  const sidebar = html.match(/<aside class="site-sidebar">[\s\S]*?<\/aside>/)?.[0] ?? "";
  const contentShell = html.match(/<div class="content-shell">[\s\S]*?<main class="app-container">/)?.[0] ?? "";

  assert.doesNotMatch(sidebar, /data-theme-toggle/);
  assert.match(contentShell, /class="content-toolbar"/);
  assert.match(contentShell, /type="button" class="theme-toggle"/);
  assert.match(contentShell, /data-theme-toggle/);
});

test("desktop sidebar has a fixed maximum width", async () => {
  const css = await readFile(path.join(process.cwd(), "assets", "css", "main.css"), "utf8");

  assert.match(css, /grid-template-columns:\s*280px minmax\(0, 1fr\)/);
});

test("homepage spacing is compact", async () => {
  const css = await readFile(path.join(process.cwd(), "assets", "css", "main.css"), "utf8");

  assert.match(css, /\.hero\s*{[^}]*padding:\s*18px 0 24px/s);
  assert.match(css, /font-size:\s*clamp\(2rem, 4\.4vw, 3\.45rem\)/);
  assert.match(css, /\.section-header\s*{[^}]*margin-top:\s*8px/s);
  assert.match(css, /\.profile-link\s*{[^}]*margin-bottom:\s*18px/s);
});

test("activity cards keep metadata away from card edge", async () => {
  const css = await readFile(path.join(process.cwd(), "assets", "css", "main.css"), "utf8");

  assert.match(css, /\.activity-card a\s*{[^}]*align-content:\s*start/s);
  assert.match(css, /\.activity-card a\s*{[^}]*padding:\s*18px 18px 28px/s);
});

test("Mermaid code blocks render as diagrams and load Mermaid", async () => {
  const contentDir = await mkdtemp(path.join(tmpdir(), "benpearson-content-"));
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));
  await mkdir(path.join(contentDir, "writing", "mermaid-post"), { recursive: true });
  await writeFile(
    path.join(contentDir, "writing", "mermaid-post", "index.md"),
    `---
title: "Mermaid Post"
content_type: lab
---

\`\`\`mermaid
flowchart TD
  A[Draft] --> B[Publish]
\`\`\`
`,
    { flag: "wx" },
  );

  await execFileAsync("/tmp/opencode/hugo", ["--contentDir", contentDir, "--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "writing", "mermaid-post", "index.html"), "utf8");

  assert.match(html, /<pre class="mermaid">\s*flowchart TD/);
  assert.match(html, /A\[Draft\] --&gt; B\[Publish\]/);
  assert.match(html, /mermaid@/);
  assert.match(html, /mermaid\.initialize\(\{ startOnLoad: true/);
});

test("plain code blocks render highlighted HTML without Hugo internals", async () => {
  const contentDir = await mkdtemp(path.join(tmpdir(), "benpearson-content-"));
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));
  await mkdir(path.join(contentDir, "writing", "code-post"), { recursive: true });
  await writeFile(
    path.join(contentDir, "writing", "code-post", "index.md"),
    `---
title: "Code Post"
content_type: lab
---

\`\`\`text
sensor.garmin_device_battery_level
\`\`\`
`,
    { flag: "wx" },
  );

  await execFileAsync("/tmp/opencode/hugo", ["--contentDir", contentDir, "--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "writing", "code-post", "index.html"), "utf8");

  assert.match(html, /<div class="highlight"><pre/);
  assert.match(html, /sensor\.garmin_device_battery_level/);
  assert.doesNotMatch(html, /\{\d+ \d+ <div class="highlight">/);
});

test("article section links preserve heading IDs and inline formatting", async () => {
  const contentDir = await mkdtemp(path.join(tmpdir(), "benpearson-content-"));
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));
  await mkdir(path.join(contentDir, "writing", "sections"), { recursive: true });
  await writeFile(
    path.join(contentDir, "writing", "sections", "index.md"),
    `---
title: "Sections"
---

# Overview
## Linked [reference](https://example.com) and \`code\` {#stable-section .important}
## Repeated
## Repeated
### Third
#### Fourth
##### Fifth
###### Sixth
`,
    { flag: "wx" },
  );

  await execFileAsync("/tmp/opencode/hugo", ["--contentDir", contentDir, "--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "writing", "sections", "index.html"), "utf8");
  const headings = Array.from(html.matchAll(/<h([1-6])\b([^>]*)>([\s\S]*?)<\/h\1>/g))
    .filter((heading) => /\bid="/.test(heading[2]));
  const expected = [
    ["1", "overview"],
    ["2", "stable-section"],
    ["2", "repeated"],
    ["2", "repeated-1"],
    ["3", "third"],
    ["4", "fourth"],
    ["5", "fifth"],
    ["6", "sixth"],
  ];

  assert.deepEqual(headings.map((heading) => [heading[1], heading[2].match(/\bid="([^"]+)"/)[1]]), expected);
  for (const [index, heading] of headings.entries()) {
    const fragments = Array.from(heading[3].matchAll(/<a\b[^>]*href="#([^"]+)"[^>]*>/g));
    assert.deepEqual(fragments.map((link) => link[1]), [expected[index][1]]);
    assert.match(fragments[0][0], /aria-label="Link to section: [^"]+"/);
  }
  assert.match(headings[1][2], /class="important"/);
  assert.match(headings[1][3], /<a href="https:\/\/example\.com">reference<\/a>/);
  assert.match(headings[1][3], /<code>code<\/code>/);
});

test("activities section renders searchable filters and activity cards", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "activities", "index.html"), "utf8");

  assert.match(html, /At Home Activities/);
  assert.match(html, /data-activity-search/);
  assert.match(html, /data-age-min/);
  assert.match(html, /data-duration-max/);
  assert.match(html, /data-indoor-filter/);
  assert.match(html, /data-outdoor-filter/);
  assert.match(html, /data-activity-card/);
});

test("activities JSON index is generated for client-side search", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const index = JSON.parse(await readFile(path.join(destination, "activities", "index.json"), "utf8"));

  assert.equal(index.length >= 200, true);
  assert.equal(typeof index[0].title, "string");
  assert.equal(typeof index[0].url, "string");
  assert.ok(Array.isArray(index[0].materials));
});

test("activity detail pages render metadata, materials, and SVG steps", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "activities", "paper-plate-owl", "index.html"), "utf8");

  assert.match(html, /Paper Plate Owl/);
  assert.match(html, /Ages /);
  assert.match(html, /Materials/);
  assert.match(html, /Illustrated Steps/);
  assert.doesNotMatch(html, /How to Set It Up/);
  assert.match(html, /src="\/activities\/paper-plate-owl\/step-0\.svg"/);
});

test("posts carry a drawing, or the first letter of the title without one", async () => {
  const root = await mkdtemp(path.join(tmpdir(), "benpearson-dots-"));
  const contentDir = path.join(root, "content");
  const destination = path.join(root, "public");
  for (const [slug, title, date] of [["drawn", "Drawn post", "2026-01-02"], ["plain", "\u201c2 Bins\u201d", "2026-01-01"]]) {
    await mkdir(path.join(contentDir, "writing", slug), { recursive: true });
    await writeFile(path.join(contentDir, "writing", slug, "index.md"), `---\ntitle: "${title}"\ndate: ${date}\n---\n\nWords.\n`);
  }
  await writeFile(path.join(contentDir, "writing", "drawn", "dots.svg"), '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0L9 9"/><path d="M9 0L0 9"/></svg>');

  await execFileAsync("/tmp/opencode/hugo", ["--contentDir", contentDir, "--destination", destination], {
    cwd: process.cwd(),
  });

  const home = await readFile(path.join(destination, "index.html"), "utf8");
  assert.match(home, /data-d="M0 0L9 9M9 0L0 9" data-letter="D"/);
  assert.match(home, /data-d="" data-letter="2"/);

  const drawn = await readFile(path.join(destination, "writing", "drawn", "index.html"), "utf8");
  assert.match(drawn, /data-stage/);
  assert.match(drawn, /Read next[\s\S]*href="\/writing\/plain\/"/);
});

test("activities pages leave the drawing out", async () => {
  const destination = await mkdtemp(path.join(tmpdir(), "benpearson-site-"));

  await execFileAsync("/tmp/opencode/hugo", ["--destination", destination], {
    cwd: process.cwd(),
  });

  const html = await readFile(path.join(destination, "activities", "index.html"), "utf8");
  assert.doesNotMatch(html, /data-stage/);
});
