// Draft-only tool. Concatenated after dot-shapes.js.
function mountDots(canvas, target) {
  const ctx = canvas.getContext("2d"), calm = matchMedia("(prefers-reduced-motion: reduce)");
  let dots = target.map(p => ({ ...p, vx: 0, vy: 0 })), last = 0, frame = 0;
  function draw(ms) {
    frame = 0;
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    if (!size) return;
    if (canvas.width !== size || canvas.height !== size) canvas.width = canvas.height = size;
    const dt = Math.min(.034, (ms - last) / 1000); last = ms;
    let moving = false;
    ctx.setTransform(size / 296, 0, 0, size / 296, size / 2, size / 2);
    ctx.clearRect(-150, -150, 300, 300);
    ctx.fillStyle = getComputedStyle(canvas).color;
    ctx.beginPath();
    dots.forEach((d, i) => {
      const p = target[i];
      if (calm.matches) Object.assign(d, { x: p.x, y: p.y, vx: 0, vy: 0 });
      else for (let s = 0; s < 3; s++) {
        d.vx += ((p.x - d.x) * 130 - 15 * d.vx) * dt / 3; d.vy += ((p.y - d.y) * 130 - 15 * d.vy) * dt / 3;
        d.x += d.vx * dt / 3; d.y += d.vy * dt / 3;
      }
      if (Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(p.x - d.x) + Math.abs(p.y - d.y) > .2) moving = true;
      ctx.moveTo(d.x + 2.7, d.y); ctx.arc(d.x, d.y, 2.7, 0, 7);
    });
    ctx.fill();
    if (moving) kick();
  }
  const kick = () => { if (!frame) frame = requestAnimationFrame(draw); };
  addEventListener("resize", kick); addEventListener("themechange", kick);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", kick);
  kick();
  return next => { target = next; last = performance.now(); kick(); };
}

const $ = s => document.getElementById(s);
const pad = $("pad"), out = $("out");
const show = mountDots(out, dotsFromLetter("?"));
let strokes = [], points = null;

const round = n => Math.round(n * 10) / 10;
// Thin out the pointer trail, then run a smooth curve through what's left.
function toPath(pts) {
  const keep = pts.filter((p, i) => i === 0 || i === pts.length - 1 || i % 3 === 0);
  if (keep.length < 3) return `M${keep.map(p => p.map(round).join(" ")).join("L")}`;
  let d = `M${keep[0].map(round).join(" ")}`;
  for (let i = 1; i < keep.length - 1; i++) {
    const end = i === keep.length - 2 ? keep[i + 1] : [(keep[i][0] + keep[i + 1][0]) / 2, (keep[i][1] + keep[i + 1][1]) / 2];
    d += `Q${keep[i].map(round).join(" ")} ${end.map(round).join(" ")}`;
  }
  // Snap nearly closed loops shut.
  const [a, z] = [keep[0], keep.at(-1)];
  return Math.hypot(a[0] - z[0], a[1] - z[1]) < 14 && pts.length > 12 ? `${d}L${a.map(round).join(" ")}` : d;
}
function refresh() {
  const d = strokes.join("");
  $("ink").setAttribute("d", d);
  show(dotsFromPath(d || "") ?? dotsFromLetter("?"));
  for (const id of ["save", "undo", "clear"]) $(id).disabled = !strokes.length;
  let tip = "";
  if (strokes.length) {
    const b = $("ink").getBBox();
    if (strokes.length > 14) tip = `That's ${strokes.length} lines. It'll be clearer with fewer.`;
    else if (Math.max(b.width, b.height) < 170) tip = "It's a bit small. Try filling more of the square.";
    else tip = "Looks good.";
  }
  $("tip").textContent = tip;
}
const at = e => {
  const r = pad.getBoundingClientRect(), c = v => Math.max(-140, Math.min(140, v));
  return [c(((e.clientX - r.left) / r.width - .5) * 296), c(((e.clientY - r.top) / r.height - .5) * 296)];
};
pad.addEventListener("pointerdown", e => { pad.setPointerCapture(e.pointerId); points = [at(e)]; });
pad.addEventListener("pointermove", e => {
  if (!points) return;
  const p = at(e), q = points.at(-1);
  if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 2) { points.push(p); $("live").setAttribute("d", `M${points.map(x => x.join(" ")).join("L")}`); }
});
const end = () => {
  if (points?.length > 2) strokes.push(toPath(points));
  points = null; $("live").setAttribute("d", ""); refresh();
};
pad.addEventListener("pointerup", end);
pad.addEventListener("pointercancel", end);
$("undo").onclick = () => { strokes.pop(); refresh(); };
$("clear").onclick = () => { strokes = []; refresh(); };
$("save").onclick = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-148 -148 296 296" fill="none" stroke="currentColor" stroke-width="4">\n${strokes.map(d => `  <path d="${d}"/>`).join("\n")}\n</svg>\n`;
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" })), download: "dots.svg" });
  a.click(); URL.revokeObjectURL(a.href);
};
$("open").onclick = () => $("file").click();
$("file").onchange = async e => {
  const file = e.target.files[0];
  if (!file) return;
  const doc = new DOMParser().parseFromString(await file.text(), "image/svg+xml");
  const found = [...doc.querySelectorAll("path")].map(p => p.getAttribute("d")).filter(Boolean);
  if (found.length) { strokes = found; refresh(); } else $("tip").textContent = "No <path> lines in that file, so there's nothing to turn into dots.";
  e.target.value = "";
};
$("copy").onclick = async () => {
  try { await navigator.clipboard.writeText($("prompt").textContent); $("copy").textContent = "Copied"; }
  catch { getSelection().selectAllChildren($("prompt")); $("copy").textContent = "Selected, now press copy"; }
};
