import { loadCases } from "../lib/board.js";
import { gsap, ScrollTrigger, startSite } from "../lib/site.js";

function connectCase() {
  const track = document.querySelector(".case-track");
  const records = track.querySelector(".case-records");
  const steps = [...track.querySelectorAll("[data-case-step]")];
  const chips = [...document.querySelectorAll(".case-nav a")];
  const activate = (index) => {
    track.dataset.caseStep = steps[index].dataset.caseStep;
    steps.forEach((step, i) => step.classList.toggle("is-active", i === index));
    chips.forEach((chip, i) => (i === index ? chip.setAttribute("aria-current", "step") : chip.removeAttribute("aria-current")));
  };
  activate(0);
  steps.forEach((step, index) => ScrollTrigger.create({
    trigger: step,
    start: "top 55%",
    end: "bottom 55%",
    onToggle: (self) => self.isActive && activate(index),
  }));
  gsap.fromTo(track, { "--case-progress": 0 }, {
    "--case-progress": 1,
    ease: "none",
    scrollTrigger: { trigger: records, start: "top 55%", end: "bottom 55%", scrub: true },
  });
}

startSite(() => {
  connectCase();
  const donut = document.querySelector(".donut svg");
  gsap.fromTo(donut, { "--draw": 0, rotate: -140 }, {
    "--draw": 1,
    rotate: -90,
    duration: 1.6,
    ease: "expo.out",
    scrollTrigger: { trigger: donut, start: "top 75%", once: true },
  });
  const phases = document.querySelector(".phases");
  gsap.fromTo(phases, { "--phase": 0 }, {
    "--phase": 1,
    ease: "none",
    scrollTrigger: { trigger: phases, start: "top 85%", end: "top 35%", scrub: true },
  });
  gsap.from(phases.children, {
    y: 30,
    autoAlpha: 0,
    stagger: 0.12,
    duration: 0.9,
    ease: "expo.out",
    scrollTrigger: { trigger: phases, start: "top 80%", once: true },
  });
  gsap.from(".duty", {
    x: 60,
    autoAlpha: 0,
    stagger: 0.12,
    duration: 1,
    ease: "expo.out",
    scrollTrigger: { trigger: ".duty-list", start: "top 80%", once: true },
  });
});

loadCases().then((cases) => {
  if (!cases?.length) return;
  const tile = document.querySelector('[data-stat="cases"]');
  tile.dataset.final = String(cases.length);
  tile.textContent = tile.dataset.final;
  document.querySelector("[data-cases-note]").textContent = "Live from the court realm";
});
