import { gsap, motionOK, startSite } from "../lib/site.js";

function connectTabs() {
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));
  function select(index, focus) {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    if (focus) tabs[index].focus();
    if (motionOK) {
      const panel = panels[index];
      gsap.fromTo(panel.querySelector(".panel-art img"), { y: 40, scale: 0.92, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.9, ease: "expo.out" });
      gsap.fromTo(panel.querySelectorAll(".panel-copy > *"), { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.05, ease: "expo.out" });
    }
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
      if (step) select((i + step + tabs.length) % tabs.length, true);
      if (event.key === "Home") select(0, true);
      if (event.key === "End") select(tabs.length - 1, true);
    });
  });
}

connectTabs();

startSite(() => {
  const cards = [...document.querySelectorAll(".combo")];
  gsap.matchMedia().add("(min-width: 861px)", () => {
    cards.slice(0, -1).forEach((card, i) => {
      gsap.fromTo(card, { scale: 1, filter: "brightness(1)" }, {
        scale: 0.92 + i * 0.015,
        filter: "brightness(0.75)",
        ease: "none",
        scrollTrigger: { trigger: cards[i + 1], start: "top 75%", end: "top 20%", scrub: true },
      });
    });
  });
  for (const card of cards) {
    gsap.from(card.querySelector("img"), {
      y: 60,
      rotate: -4,
      autoAlpha: 0,
      duration: 1.2,
      ease: "expo.out",
      scrollTrigger: { trigger: card, start: "top 75%", once: true },
    });
  }
});
