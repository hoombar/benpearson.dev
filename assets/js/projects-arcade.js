// One project on the stage at a time, playable without leaving the page.
// Without JavaScript every project is simply listed in full.
const arcade = document.querySelector("[data-arcade]");
const panels = [...arcade.querySelectorAll(".arcade-panel")];
const links = [...arcade.querySelectorAll(".arcade-picker a")];
const roomy = matchMedia("(min-width: 880px)");

function stop(panel, refocus = false) {
  const frame = panel.querySelector("iframe");
  if (!frame) return;
  frame.remove();
  panel.querySelector(".arcade-running").hidden = true;
  if (refocus) panel.querySelector("[data-play]").focus();
}
function pick(slug) {
  const chosen = panels.find(p => p.id === slug) ?? panels[0];
  for (const panel of panels) {
    if (panel !== chosen) stop(panel);
    panel.hidden = panel !== chosen;
  }
  for (const link of links) {
    if (link.hash === `#${chosen.id}`) link.setAttribute("aria-current", "true");
    else link.removeAttribute("aria-current");
  }
  dispatchEvent(new Event("scroll")); // redraw the sidebar dots
  return chosen;
}
for (const link of links) link.addEventListener("click", e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  history.replaceState(null, "", link.hash);
  const chosen = pick(link.hash.slice(1));
  if (chosen.getBoundingClientRect().top < 0) chosen.scrollIntoView({ block: "start" });
});
addEventListener("hashchange", () => pick(location.hash.slice(1)));
for (const panel of panels) {
  panel.querySelector("[data-play]")?.addEventListener("click", e => {
    // Phones are too small to play inside a box, so they follow the link.
    if (!roomy.matches || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    const frame = document.createElement("iframe");
    frame.src = e.currentTarget.href;
    frame.title = e.currentTarget.dataset.frameTitle;
    frame.allow = "autoplay; fullscreen; gamepad";
    frame.addEventListener("load", () => frame.focus());
    panel.querySelector(".arcade-screen").append(frame);
    panel.querySelector(".arcade-running").hidden = false;
  });
  panel.querySelector("[data-stop]").addEventListener("click", () => stop(panel, true));
  panel.querySelector("[data-full]").addEventListener("click", () => panel.querySelector("iframe")?.requestFullscreen?.());
}
arcade.classList.add("ready");
pick(location.hash.slice(1));
