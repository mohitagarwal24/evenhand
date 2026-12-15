const GLYPHS = "/<>[]{}()`;:&%$#@!?*+=~^|";
const DURATION = 900;

function play(element) {
  element.dataset.final ??= element.textContent;
  const start = performance.now();

  function step(now) {
    const final = element.dataset.final;
    element.setAttribute("aria-label", final);
    const progress = Math.min(1, (now - start) / DURATION);
    const settled = Math.floor(progress * final.length);
    const fragment = document.createDocumentFragment();
    fragment.append(final.slice(0, settled));
    for (let i = settled; i < final.length; i++) {
      const glyph = document.createElement("span");
      glyph.className = "scramble-glyph";
      glyph.textContent = final[i] === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      fragment.append(glyph);
    }
    element.replaceChildren(fragment);
    if (progress < 1) requestAnimationFrame(step);
    else {
      element.textContent = final;
      element.removeAttribute("aria-label");
    }
  }
  requestAnimationFrame(step);
}

export function connectScramble(elements, reducedMotion) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (!reducedMotion.matches) play(entry.target);
    }
  }, { threshold: .6 });
  for (const element of elements) observer.observe(element);
}
