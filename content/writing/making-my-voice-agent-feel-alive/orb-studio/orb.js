import { mountOrb } from "./renderer.js";
const canvas = document.querySelector("canvas");
const sound = document.querySelector("#sound");
const buttons = document.querySelectorAll("[data-state]");
const bounce = document.querySelector("#bounce");
const amplitude = document.querySelector("#amplitude");
const stretch = document.querySelector("#stretch");
const effects = document.querySelector("#speech-effects");
const states = {
  listening: ["Listening", 188, "voice.mp3"],
  speaking: ["Speaking", 28, "voice.mp3"],
  music: ["On hold", 188, "hold.mp3"],
  tool: ["Thinking", 38, null],
  idle: ["Idle", 158],
};
let state, analyser, player, enabled = false;
function select(next) {
  state = next;
  effects.classList.toggle("listening", state === "listening");
  effects.hidden = state !== "speaking" && state !== "listening";
  const [title, hue, file] = states[state];
  for (const button of buttons) button.setAttribute("aria-pressed", button.dataset.state === state);
  const status = document.querySelector("#status");
  status.textContent = title;
  status.style.color = `hsl(${hue} 95% 77%)`;
  player?.pause();
  const hint = document.querySelector("#hint");
  hint.textContent = file ? "Simulated motion · Turn sound on for real audio" : "Silent state";
  if (enabled && file) {
    player.src = file;
    hint.textContent = state === "music" ? "Playing hold music" : "Playing voice samples";
    player.play().catch(error => {
      if (error.name !== "AbortError") hint.textContent = "Audio unavailable · Simulated motion";
    });
  }
}
sound.onclick = () => {
  if (!player) {
    const audio = new AudioContext();
    analyser = audio.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.45;
    player = new Audio();
    player.loop = true;
    audio.createMediaElementSource(player).connect(analyser).connect(audio.destination);
  }
  analyser.context.resume();
  enabled = !enabled;
  sound.setAttribute("aria-pressed", enabled);
  sound.querySelector("span").textContent = enabled ? "Sound on" : "Sound off";
  document.querySelector("#waves").setAttribute("d", enabled
    ? "M17 8q4 4 0 8M20 5q6 7 0 14" : "m17 10 5 5m0-5-5 5");
  select(state);
};
for (const button of buttons) button.onclick = () => select(button.dataset.state);
for (const slider of [bounce, amplitude, stretch]) {
  slider.oninput = () => slider.parentElement.querySelector("output").value = `${slider.value}%`;
  slider.oninput();
}
select(location.hash === "#listening" ? "listening" : "speaking");

const readState = () => ({
  state, analyser: enabled && !player.paused ? analyser : null,
  simulate: true, bounce: bounce.value, amplitude: amplitude.value,
  stretch: stretch.valueAsNumber,
});
let stop;
new IntersectionObserver(([entry]) => {
  if (entry.isIntersecting) {
    stop ??= mountOrb(canvas, readState);
  } else {
    stop?.();
    stop = null;
    if (enabled) sound.click();
  }
}).observe(canvas);
