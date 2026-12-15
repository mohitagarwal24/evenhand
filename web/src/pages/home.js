import { connectMorph } from "../iso/morph.js";
import { assembly, settlementStack } from "../iso/scenes.js";
import { loadStats } from "../lib/board.js";
import { gsap, ScrollTrigger, SplitText, startSite } from "../lib/site.js";

const smooth = (u) => u * u * (3 - 2 * u);

function connectStack(section, lenis) {
  const texts = [...section.querySelectorAll(".stack-text")];
  const pager = section.querySelector(".stack-pager");
  const buttons = [...pager.querySelectorAll("button")];
  const count = section.querySelector(".stack-count b");
  const morph = connectMorph(section.querySelector(".stack-canvas"), settlementStack);
  const n = texts.length;
  const splits = texts.map((text) => SplitText.create(text.querySelectorAll("h3, p"), { type: "lines", mask: "lines", linesClass: "split-line" }));
  let active = -1;
  let trigger;

  function show(index, direction) {
    if (index === active) return;
    const previous = active;
    active = index;
    count.textContent = String(index + 1).padStart(2, "0");
    buttons.forEach((button, i) => (i === index ? button.setAttribute("aria-current", "step") : button.removeAttribute("aria-current")));
    texts.forEach((text, i) => {
      text.classList.toggle("is-active", i === index || i === previous);
      text.setAttribute("aria-hidden", String(i !== index));
    });
    if (previous >= 0) {
      gsap.killTweensOf(splits[previous].lines);
      gsap.to(splits[previous].lines, {
        yPercent: -110 * direction,
        duration: 0.45,
        stagger: 0.03,
        ease: "power3.in",
        onComplete: () => texts[previous].classList.toggle("is-active", previous === active),
      });
    }
    gsap.killTweensOf(splits[index].lines);
    gsap.fromTo(splits[index].lines, { yPercent: 110 * direction }, {
      yPercent: 0,
      duration: 0.8,
      stagger: 0.05,
      delay: previous >= 0 ? 0.25 : 0,
      ease: "expo.out",
    });
  }

  gsap.matchMedia().add("(min-height: 560px)", () => {
    section.classList.add("is-pinned");
    pager.hidden = false;
    show(0, 1);
    let lastS = 0;
    trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: () => `+=${innerHeight * (n - 1) * 0.9}`,
      pin: true,
      scrub: true,
      onUpdate(self) {
        const local = self.progress * (n - 1);
        const k = Math.min(n - 2, Math.floor(local));
        const s = k + smooth(Math.min(1, Math.max(0, (local - k - 0.18) / 0.64)));
        morph.set(s);
        show(Math.round(s), s >= lastS ? 1 : -1);
        lastS = s;
      },
    });
    return () => {
      trigger = null;
      section.classList.remove("is-pinned");
      pager.hidden = true;
      texts.forEach((text) => text.classList.remove("is-active"));
      active = -1;
    };
  });

  buttons.forEach((button, i) => button.addEventListener("click", () => {
    if (!trigger) return;
    lenis.scrollTo(trigger.start + (trigger.end - trigger.start) * (i / (n - 1)), { duration: 1.2 });
  }));
}

function connectAssembly(section) {
  const stage = section.querySelector(".assembly-stage");
  const morph = connectMorph(section.querySelector(".assembly-canvas"), assembly, { pad: 0.04 });
  morph.set(0.001);
  ScrollTrigger.create({
    trigger: stage,
    start: "top top",
    end: () => `+=${innerHeight * 0.9}`,
    pin: true,
    scrub: true,
    onUpdate: (self) => morph.set(smooth(self.progress)),
  });
  gsap.fromTo(section.querySelector(".assembly-title"), { scale: 0.86, autoAlpha: 0.2 }, {
    scale: 1,
    autoAlpha: 1,
    ease: "none",
    scrollTrigger: { trigger: stage, start: "top 85%", end: "top top", scrub: true },
  });
}

function connectVerified(section) {
  gsap.fromTo(section.querySelector(".verified-art"), { x: 140, y: -70, rotate: -4 }, {
    x: 0,
    y: 0,
    rotate: 0,
    ease: "none",
    scrollTrigger: { trigger: section, start: "top bottom", end: "center center", scrub: true },
  });
}

startSite(({ lenis }) => {
  connectStack(document.querySelector(".stack"), lenis);
  connectAssembly(document.querySelector(".assembly"));
  connectVerified(document.querySelector(".verified"));
});
loadStats();
