import { connectField } from "../lib/field.js";

const slides = [...document.querySelectorAll(".slide")];
const prev = document.querySelector("#prev");
const next = document.querySelector("#next");
const progress = document.querySelector("#slide-index");
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fields = [...document.querySelectorAll(".mark-field")].map((canvas) => connectField(canvas));
let index = Math.max(0, Math.min(slides.length - 1, Number(location.hash.slice(1)) - 1 || 0));

function fit() {
  const scale = Math.min(innerWidth / 1600, innerHeight / 900);
  document.documentElement.style.setProperty("--fit", scale);
}
function show(i) {
  index = Math.min(slides.length - 1, Math.max(0, i));
  slides.forEach((slide, n) => { slide.hidden = n !== index; });
  prev.disabled = index === 0;
  next.disabled = index === slides.length - 1;
  progress.value = `${index + 1} / ${slides.length}`;
  history.replaceState(null, "", `#${index + 1}`);
}
prev.onclick = () => show(index - 1);
next.onclick = () => show(index + 1);
addEventListener("keydown", (event) => {
  if (["ArrowLeft", "PageUp"].includes(event.key)) show(index - 1);
  if (["ArrowRight", "PageDown", " "].includes(event.key)) { event.preventDefault(); show(index + 1); }
});
addEventListener("resize", fit);
addEventListener("beforeprint", () => slides.forEach((slide) => { slide.hidden = false; }));
addEventListener("afterprint", () => show(index));
fields.forEach((setAnimated) => setAnimated(!reduced));
document.querySelector(".deck-nav").hidden = false;
fit();
show(index);
