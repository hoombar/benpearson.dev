// The big preview follows whichever project post-dots.js has marked as current.
const figures = new Map([...document.querySelectorAll("[data-for]")].map(f => [f.dataset.for, f]));
const items = document.querySelectorAll("[data-preview]");
const show = () => {
  const now = document.querySelector("[data-preview].now");
  if (now) for (const [name, figure] of figures) figure.classList.toggle("on", name === now.dataset.preview);
};
const watcher = new MutationObserver(show);
for (const item of items) watcher.observe(item, { attributes: true, attributeFilter: ["class"] });
show();
