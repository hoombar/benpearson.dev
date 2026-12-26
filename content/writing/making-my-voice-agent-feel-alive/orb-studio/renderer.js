// Both Orb Studio and the live conversation use the same persistent springs.
export function mountOrb(canvas, readState) {
  const ctx = canvas.getContext("2d");
  const count = 144;
  const tau = 2 * Math.PI;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");

  // Sample each stroke by distance, then match particles in angular order so
  // the ring folds in on itself rather than crossing through the centre.
  function outline(strokes) {
    const points = [];
    for (const [n, d] of strokes) {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      const length = path.getTotalLength();
      for (let i = 0; i < n; i++) points.push(path.getPointAtLength(length * i / n));
    }
    return points.sort((a, b) => Math.atan2(a.y, a.x) - Math.atan2(b.y, b.x));
  }

  const notes = outline([
    [96, "M-78 57 V-75 L93 -110 V40 M75 24 V-81 L-60 -52 V75"],
    [24, "M-60 75 A34 23 -22 1 1 -125 91 A34 23 -22 1 1 -60 75"],
    [24, "M93 40 A34 23 -22 1 1 28 56 A34 23 -22 1 1 93 40"],
  ]);
  const face = outline([
    [69, "M-110 57 A126 126 0 1 1 -15 126"],
    [8, "M-90 -54 Q-69 -82 -35 -67"],
    [8, "M8 -54 Q40 -40 66 -45"],
    [6, "M-54 -32 a5 10 0 1 0 .1 0"],
    [6, "M30 -18 a5 10 0 1 0 .1 0"],
    [8, "M-52 36 Q-28 20 8 32"],
    [39, "M-101 111 L-121 76 Q-125 54 -104 62 L-82 80 L12 49 Q32 46 24 68 L-29 92 Q-17 136 -70 135 Q-92 134 -101 111"],
  ]);
  const dots = Array.from({length: count}, (_, i) => {
    const angle = tau * i / count - Math.PI;
    const u = Math.cos(angle), v = Math.sin(angle);
    return {u, v, x:128*u, y:128*v, vx:0, vy:0, level:0, history:new Float32Array(18)};
  });

  const bins = new Uint8Array(512);
  const bands = new Float32Array(24);

  function spectrum(t, analyser, simulate) {
    if (!analyser && !simulate) {
      bands.fill(0);
      return 0;
    }
    analyser?.getByteFrequencyData(bins);
    let peak = 0;
    for (let i = 0; i < bands.length; i++) {
      if (analyser) {
        // Log-spaced bands from 90 Hz to 7.2 kHz.
        const bin = j => Math.round(90 * 80 ** (j / bands.length) * analyser.fftSize / analyser.context.sampleRate);
        let level = 0;
        const lo = bin(i), hi = Math.min(bins.length, Math.max(lo+1, bin(i+1)));
        for (let k = lo; k < hi; k++) level = Math.max(level, bins[k]);
        bands[i] = Math.min(1, Math.max(0, (level - 30) / 155)) ** 1.15;
      } else {
        const syllable = 0.6 + 0.23*Math.sin(t*8) + 0.17*Math.sin(t*17);
        bands[i] = syllable * (0.5 + 0.3*Math.sin(i*1.2 + t*5) + 0.2*Math.cos(i*2.3 - t*7));
      }
      peak = Math.max(peak, bands[i]);
    }
    return peak;
  }

  const hues = {idle:158, speaking:28, listening:188, music:188, tool:38, connecting:48, error:0, muted:190};
  const colours = Array.from({length: 29}, (_, i) => {
    const level = i/28;
    // White → orange (#ff8800) → red.
    const green = level <= 0.5 ? 255 - 238*level : 272*(1-level);
    const blue = 255*Math.max(0, 1-2*level);
    const cyan = level <= 0.5 ? 255 - 68*level : 366 - 290*level;
    return {warm: `rgb(255 ${green} ${blue})`, cool: `rgb(${blue} ${cyan} 255)`, dots: []};
  });
  let last = 0, hue, previous, frame = 0;
  let request = requestAnimationFrame(draw);
  function draw(ms) {
    request = requestAnimationFrame(draw);
    const {state, analyser, simulate = false, bounce = 65, amplitude = 70,
      stretch = 60} = readState();
    const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio, 2));
    if (!size || (reduce.matches && previous === state && canvas.width === size)) return;
    previous = reduce.matches ? state : null;
    frame++;
    const dt = Math.min(0.04, (ms-last)/1000);
    last = ms;
    const t = reduce.matches ? 0 : ms/1000;
    if (canvas.width !== size) canvas.width = canvas.height = size;
    ctx.setTransform(size/512, 0, 0, size/512, size/2, size/2);
    ctx.clearRect(-256, -256, 512, 512);
    const shape = state === "music" ? notes : state === "tool" ? face : null;
    const inward = state === "listening";
    const voice = state === "speaking" || inward;
    const targetHue = hues[state];
    if (hue === undefined || reduce.matches) hue = targetHue;
    hue = (hue + ((targetHue - hue + 540) % 360 - 180) * (1-Math.exp(-dt*8)) + 360) % 360;
    const smoothing = 1-Math.exp(-dt*24);
    const gain = reduce.matches ? 0 : amplitude/100;
    const peak = spectrum(t, analyser, simulate && (state === "music" || voice)) * gain;
    ctx.globalAlpha = state === "muted" ? 0.45 : 1;
    const glow = ctx.createRadialGradient(0,0,0,0,0,250);
    glow.addColorStop(0, `hsla(${hue},90%,58%,0.04)`);
    glow.addColorStop(0.54, `hsla(${hue},95%,58%,${0.12+peak*0.1})`);
    glow.addColorStop(1, `hsla(${hue},95%,58%,0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(-256,-256,512,512);

    const damping = 34 - bounce * 0.26;
    const steps = Math.max(1, Math.ceil(dt*120));
    const h = dt/steps;
    const scale = 1 + peak*0.1 + gain*0.026*Math.sin(t*3);
    const tilt = gain * Math.sin(t*2.4) * (state === "music" ? 0.16 : 0.07);
    for (let i=0; i<count; i++) {
      const dot = dots[i];
      let x, y;
      if (shape) {
        x = shape[i].x * scale - shape[i].y * tilt;
        y = shape[i].y * scale + shape[i].x * tilt - peak*16;
      } else {
        const b = i * bands.length/count;
        const a = Math.floor(b);
        const f = (1-Math.cos(Math.PI*(b-a)))/2;
        const level = bands[a]*(1-f) + bands[(a+1)%bands.length]*f;
        if (voice) {
          // Smooth the EQ before applying the motion gain so amplitude only affects travel.
          dot.level += (level-dot.level)*smoothing;
          colours[Math.round(dot.level*(colours.length-1))].dots.push(dot);
        }
        const r = inward ? 158 + gain*(5*Math.sin(t*2) - 62*level)
          : voice ? 128 + gain*90*level
          : state === "connecting" ? 120 + gain*15*Math.sin(t*6) : 119 + gain*8*Math.sin(t*2);
        x = r*dot.u;
        y = r*dot.v;
      }
      // Preserve momentum across state changes. Small substeps keep the
      // spring stable on slower phones and after backgrounding the tab.
      for (let j=0; j<steps; j++) {
        dot.vx += ((x-dot.x)*320 - damping*dot.vx)*h;
        dot.vy += ((y-dot.y)*320 - damping*dot.vy)*h;
        dot.x += dot.vx*h;
        dot.y += dot.vy*h;
      }
      if (reduce.matches) Object.assign(dot, {x,y,vx:0,vy:0});
      const slot = 2 * (frame % 9);
      dot.history[slot] = dot.x;
      dot.history[slot + 1] = dot.y;
    }
    if (voice) {
      // Trail the radial spring velocity, ignoring sideways motion during
      // morphs. Soft-limit the length and collapse to a dot at each reversal.
      ctx.lineWidth = 4.3;
      ctx.lineCap = "round";
      for (const colour of colours) {
        if (!colour.dots.length) continue;
        ctx.beginPath();
        for (const dot of colour.dots) {
          const velocity = dot.vx*dot.u + dot.vy*dot.v;
          const length = 0.5*stretch*Math.tanh(velocity/320);
          ctx.moveTo(dot.x, dot.y);
          ctx.lineTo(dot.x - length*dot.u, dot.y - length*dot.v);
        }
        colour.dots.length = 0;
        ctx.strokeStyle = ctx.shadowColor = inward ? colour.cool : colour.warm;
        ctx.shadowBlur = size/48;
        ctx.stroke();
        ctx.shadowBlur = 0;
        ctx.stroke();
      }
      return;
    }
    for (const age of reduce.matches ? [0] : [8,4,0]) {
      if (frame <= age) continue;
      const slot = 2 * ((frame - age) % 9);
      ctx.beginPath();
      for (const dot of dots) {
        const x = dot.history[slot], y = dot.history[slot + 1];
        const r = age ? 1.6 : 2.15;
        ctx.moveTo(x+r,y);
        ctx.arc(x,y,r,0,tau);
      }
      ctx.fillStyle = `hsla(${hue},100%,${age ? 65 : 82}%,${age ? 1/age : 1})`;
      if (!age) {
        ctx.shadowColor = `hsl(${hue} 100% 60%)`;
        ctx.shadowBlur = size/48;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    }
  }
  return () => cancelAnimationFrame(request);
}
