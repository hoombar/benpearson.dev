// Concatenated after dot-shapes.js. Everything here is driven by scroll position,
// so it behaves the same with a thumb as with a mouse.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const hash = i => (i * 89 % COUNT) / COUNT;
const shapes = new Map();
function shapeOf(el) {
  const key = el.dataset.d || `letter ${el.dataset.letter}`;
  if (!shapes.has(key)) shapes.set(key, (el.dataset.d && dotsFromPath(el.dataset.d)) || dotsFromLetter(el.dataset.letter));
  return shapes.get(key);
}
// The spot on screen we treat as "where you're reading". It slides down the
// screen as you near the end of the page, so the last post always gets a turn.
function readingLine() {
  const max = document.documentElement.scrollHeight - innerHeight;
  return innerHeight * (.28 + .67 * (max > 0 ? clamp(scrollY / max) : 0));
}
// Runs step(dt) each frame until it returns false. Call the result to wake it.
function loop(step) {
  let frame = 0, last = 0;
  const run = ms => { frame = 0; const dt = clamp((ms - last) / 1000, .001, .034); last = ms; if (step(dt)) wake(); };
  const wake = () => { if (!frame) frame = requestAnimationFrame(run); };
  addEventListener("scroll", wake, { passive: true });
  new ResizeObserver(wake).observe(document.body);
  new MutationObserver(wake).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", wake);
  wake();
  return wake;
}
function fit(canvas, w, h, most = 2) {
  const s = Math.min(devicePixelRatio, most), W = Math.round(w * s), H = Math.round(h * s);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return ctx;
}
function spring(d, x, y, k, dt) {
  if (calm.matches) { d.x = x; d.y = y; d.vx = d.vy = 0; return false; }
  const c = 1.7 * Math.sqrt(k), n = 3, s = dt / n;
  for (let i = 0; i < n; i++) {
    d.vx += ((x - d.x) * k - c * d.vx) * s; d.vy += ((y - d.y) * k - c * d.vy) * s;
    d.x += d.vx * s; d.y += d.vy * s;
  }
  return Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(x - d.x) + Math.abs(y - d.y) > .25;
}
// The post nearest the reading line, unless a mouse or the keyboard is on another one.
function chooser(elements, wake) {
  let held = null;
  addEventListener("scroll", () => { held = null; }, { passive: true });
  for (const el of elements) {
    el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") { held = el; wake(); } });
    el.addEventListener("focusin", () => { if (el.querySelector(":focus-visible")) { held = el; wake(); } });
  }
  return () => {
    if (held?.isConnected && held.offsetParent) return held;
    const line = readingLine();
    const boxes = elements.filter(el => el.offsetParent).map(el => ({ el, r: el.getBoundingClientRect() }));
    let best = null, gap = Infinity;
    for (const { el, r } of boxes) {
      // Tiles side by side take turns, left to right, as the line moves down their row.
      const row = boxes.filter(b => Math.abs(b.r.top - r.top) < 2);
      const turn = (row.filter(b => b.r.left < r.left).length + .5) / row.length;
      const spot = r.top + r.height * turn;
      if (spot < 0 || spot > innerHeight) continue;
      if (Math.abs(spot - line) < gap) { gap = Math.abs(spot - line); best = el; }
    }
    return best;
  };
}

// One drawing that stays on screen and matches the post you've scrolled to.
// In an article it's the post's own drawing, filling in as you read.
const stage = document.querySelector("[data-stage]"), label = document.querySelector("[data-stage-title]");
const header = document.querySelector(".site-sidebar"), article = document.querySelector("[data-article]"), body = document.querySelector(".article-body");
const cards = article ? [] : [...document.querySelectorAll("[data-card]")];
let current = null, dots = null, target = null;
function set(el) {
  if (el === current) return;
  current?.classList.remove("now");
  current = el;
  if (el !== article) el.classList.add("now");
  target = shapeOf(el);
  dots ??= target.map(p => ({ ...p, vx: 0, vy: 0 }));
  label.textContent = el.dataset.title;
  label.href = el === article ? "#" : el.querySelector("a").href;
}
let choose;
const wake = loop(dt => {
  const next = article ?? choose?.() ?? current ?? cards.find(c => c.offsetParent);
  if (!next) return false;
  set(next);
  // On a phone the bar slides in once the header has scrolled away.
  stage.parentElement.classList.toggle("shown", header.getBoundingClientRect().bottom <= 0);
  // On a desktop the drawing is centred between the sidebar links and the bottom of the window.
  const end = `${Math.round(header.lastElementChild.getBoundingClientRect().bottom - header.getBoundingClientRect().top)}px`;
  if (stage.parentElement.style.getPropertyValue("--links-end") !== end) stage.parentElement.style.setProperty("--links-end", end);
  const size = Math.min(stage.clientWidth, stage.clientHeight), w = stage.clientWidth, h = stage.clientHeight;
  if (!size) return false;
  const ctx = fit(stage, w, h, 3), scale = size / 288, R = Math.max(1.05, 3 * scale);
  ctx.translate(w / 2, h / 2);
  ctx.fillStyle = getComputedStyle(stage).color;
  let lit = COUNT;
  if (article) {
    const r = body.getBoundingClientRect();
    lit = Math.round(COUNT * clamp((innerHeight * .75 - r.top) / Math.max(1, r.height)));
  }
  let moving = false;
  const spots = dots.map((d, i) => { if (spring(d, target[i].x, target[i].y, 60 + 90 * hash(i), dt)) moving = true; return d; });
  for (const [from, to, alpha] of [[0, lit, 1], [lit, COUNT, .34]]) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    for (const d of spots.slice(from, to)) { ctx.moveTo(d.x * scale + R, d.y * scale); ctx.arc(d.x * scale, d.y * scale, R, 0, 7); }
    ctx.fill();
  }
  return moving;
});
choose = chooser(cards, wake);
wake();
