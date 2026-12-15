import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import { connectField } from "./field.js";
import "./realms.js";
import { connectScramble } from "./scramble.js";
import { connectWallet } from "./wallet.js";

gsap.registerPlugin(ScrollTrigger, SplitText);

export const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
export const motionOK = !reducedMotion.matches;
export { gsap, ScrollTrigger, SplitText };

const DISMISS_KEY = "evenhand-announcement-dismissed";
const topbar = document.querySelector(".topbar");

function connectAnnouncement() {
  const close = document.querySelector(".announcement-close");
  if (!topbar || !close) return;
  try {
    if (sessionStorage.getItem(DISMISS_KEY)) topbar.classList.add("no-announcement");
  } catch { /* Storage can be unavailable in private modes. */ }
  close.hidden = false;
  close.addEventListener("click", () => {
    topbar.classList.add("no-announcement");
    try { sessionStorage.setItem(DISMISS_KEY, "1"); } catch { /* ignore */ }
  });
}

function connectNav() {
  const nav = document.querySelector(".nav");
  const toggle = document.querySelector(".nav-toggle");
  if (!nav || !toggle) return;
  const set = (open) => {
    nav.classList.toggle("is-open", open);
    toggle.setAttribute("aria-expanded", String(open));
  };
  toggle.addEventListener("click", () => set(!nav.classList.contains("is-open")));
  document.addEventListener("keydown", (event) => event.key === "Escape" && set(false));
  document.addEventListener("click", (event) => !nav.contains(event.target) && set(false));
}

function connectTopbarHide() {
  let last = scrollY;
  addEventListener("scroll", () => {
    const y = scrollY;
    topbar?.classList.toggle("is-hidden", y > 120 && y > last);
    last = y;
  }, { passive: true });
}

function smoothScroll() {
  const lenis = new Lenis({ lerp: 0.11, anchors: { offset: -96 } });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

function splitReveal(element) {
  const split = SplitText.create(element, {
    type: "lines",
    linesClass: "split-line",
    mask: "lines",
    autoSplit: true,
    onSplit(self) {
      return gsap.from(self.lines, {
        yPercent: 110,
        duration: 1.05,
        stagger: 0.09,
        ease: "expo.out",
        scrollTrigger: { trigger: element, start: "top 86%", once: true },
      });
    },
  });
  return split;
}

function revealUps() {
  for (const element of document.querySelectorAll("[data-reveal]")) {
    gsap.from(element, {
      y: 36,
      autoAlpha: 0,
      duration: 1,
      ease: "expo.out",
      delay: Number(element.dataset.reveal) || 0,
      scrollTrigger: { trigger: element, start: "top 90%", once: true },
    });
  }
  for (const group of document.querySelectorAll("[data-stagger]")) {
    gsap.from(group.children, {
      y: 48,
      autoAlpha: 0,
      duration: 1.1,
      stagger: 0.1,
      ease: "expo.out",
      scrollTrigger: { trigger: group, start: "top 85%", once: true },
    });
  }
}

function boundaries() {
  for (const boundary of document.querySelectorAll(".boundary")) {
    gsap.fromTo(boundary, { "--spread": 0 }, {
      "--spread": 1,
      ease: "none",
      scrollTrigger: { trigger: boundary, start: "top 95%", end: "top 35%", scrub: true },
    });
  }
}

function heroIntro() {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const parts = hero.querySelectorAll(".hero-network, .hero-sub, .hero .actions, .hero-card");
  const title = hero.querySelector("h1");
  const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
  if (title) {
    SplitText.create(title, {
      type: "lines",
      linesClass: "split-line",
      mask: "lines",
      onSplit: (self) => tl.from(self.lines, { yPercent: 115, duration: 1.3, stagger: 0.1 }, 0.1),
    });
  }
  tl.from(parts, { y: 24, autoAlpha: 0, duration: 1.1, stagger: 0.08 }, 0.45);
  const inner = hero.querySelector(".hero-inner");
  if (inner) {
    gsap.to(inner, {
      yPercent: -18,
      autoAlpha: 0.2,
      ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
    });
  }
}

/**
 * `setup` runs before the generic reveals so that pinned sections exist
 * when the triggers below them measure their positions.
 */
export function startSite(setup) {
  connectAnnouncement();
  connectNav();
  connectWallet();
  connectTopbarHide();
  const fields = [...document.querySelectorAll("canvas.field")].map(connectField);
  for (const setAnimated of fields) setAnimated(motionOK);
  connectScramble(document.querySelectorAll("[data-scramble]"), reducedMotion);
  reducedMotion.addEventListener("change", () => location.reload());

  if (!motionOK) return;
  document.documentElement.classList.add("motion");
  const lenis = smoothScroll();
  document.fonts.ready.then(() => {
    heroIntro();
    setup?.({ lenis });
    for (const element of document.querySelectorAll("[data-split]")) splitReveal(element);
    revealUps();
    boundaries();
    ScrollTrigger.refresh();
    if (location.hash) {
      const target = document.querySelector(location.hash);
      if (target) lenis.scrollTo(target, { immediate: true, offset: -96 });
    }
  });
}
