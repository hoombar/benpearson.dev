// Turns line drawings, or a letter, into exactly 144 dots. Shared by the site and the dot maker.
const COUNT = 144;
const NS = "http://www.w3.org/2000/svg";
const byAngle = pts => pts.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
function dotsFromPath(d) {
  // Split compound strokes so dots never land in the gap between them.
  let strokes = d.split(/(?=M)/).filter(s => s.trim()).map(s => {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", s);
    const length = p.getTotalLength(), a = p.getPointAtLength(0), b = p.getPointAtLength(length);
    return { p, length, closed: Math.hypot(a.x - b.x, a.y - b.y) < 1 };
  }).filter(s => s.length > 1).sort((a, b) => b.length - a.length).slice(0, 48);
  if (!strokes.length) return null;
  const total = strokes.reduce((n, s) => n + s.length, 0);
  const share = strokes.map(s => Math.max(2, Math.round(COUNT * s.length / total)));
  let over = share.reduce((a, b) => a + b, 0) - COUNT;
  for (let i = 0; over !== 0; i = (i + 1) % share.length) {
    if (over > 0 && share[i] > 2) { share[i]--; over--; } else if (over < 0) { share[i]++; over++; }
  }
  return byAngle(strokes.flatMap((s, i) => Array.from({ length: share[i] }, (_, j) => {
    const q = s.p.getPointAtLength(s.length * j / (s.closed ? share[i] : share[i] - 1));
    return { x: q.x, y: q.y };
  })));
}
function dotsFromLetter(letter) {
  const c = document.createElement("canvas"), x = c.getContext("2d", { willReadFrequently: true });
  c.width = c.height = 256;
  x.font = "800 270px system-ui, sans-serif";
  x.textAlign = "center";
  const m = x.measureText(letter.toUpperCase());
  x.fillText(letter.toUpperCase(), 128 - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, 128 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
  const data = x.getImageData(0, 0, 256, 256).data, inside = (a, b) => data[(Math.round(b) * 256 + Math.round(a)) * 4 + 3] > 120;
  // Tighten a grid until at least 144 dots fit inside the letter, then thin it evenly.
  for (let step = 26; step > 3; step -= .25) {
    const pts = [];
    for (let b = step / 2, row = 0; b < 255; b += step * .87, row++) for (let a = row % 2 ? step : step / 2; a < 255; a += step) if (inside(a, b)) pts.push({ x: a - 128, y: b - 128 });
    if (pts.length >= COUNT) return byAngle(Array.from({ length: COUNT }, (_, i) => pts[Math.floor(i * pts.length / COUNT)]));
  }
  return byAngle(Array.from({ length: COUNT }, (_, i) => ({ x: 120 * Math.cos(i * Math.PI / 72), y: 120 * Math.sin(i * Math.PI / 72) })));
}
