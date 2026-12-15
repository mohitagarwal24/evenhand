import { connectBoard } from "../lib/board.js";
import { connectPricing } from "../lib/pricing.js";
import { gsap, startSite } from "../lib/site.js";

const setTrace = connectPricing(document.querySelector("#pricing"));
connectBoard(document.querySelector("#board"));

startSite(() => {
  const why = document.querySelector(".why-stage");
  gsap.fromTo(why.querySelector(".why-coins"), { yPercent: 70, scale: 0.8, autoAlpha: 0.2 }, {
    yPercent: -50,
    scale: 1.1,
    autoAlpha: 0.75,
    ease: "none",
    scrollTrigger: { trigger: why, start: "top bottom", end: "bottom top", scrub: true },
  });
  gsap.fromTo(why.querySelector(".why-title"), { scale: 0.9 }, {
    scale: 1.05,
    ease: "none",
    scrollTrigger: { trigger: why, start: "top bottom", end: "bottom top", scrub: true },
  });

  const rule = document.querySelector(".market-rule");
  gsap.fromTo(rule, { "--rule": 0 }, {
    "--rule": 1,
    ease: "none",
    scrollTrigger: { trigger: rule, start: "top 90%", end: "top 45%", scrub: true },
  });

  for (const art of document.querySelectorAll(".type-art img")) {
    gsap.fromTo(art, { yPercent: 14 }, {
      yPercent: -10,
      ease: "none",
      scrollTrigger: { trigger: art, start: "top bottom", end: "bottom top", scrub: true },
    });
  }

  const trace = { value: 0 };
  setTrace(0);
  gsap.to(trace, {
    value: 1,
    ease: "none",
    onUpdate: () => setTrace(trace.value),
    scrollTrigger: { trigger: "#loss-chart", start: "top 85%", end: "top 40%", scrub: true },
  });

  gsap.fromTo(".setup-art img", { y: 60, rotate: -3 }, {
    y: -30,
    rotate: 0,
    ease: "none",
    scrollTrigger: { trigger: ".setup", start: "top bottom", end: "bottom top", scrub: true },
  });
});
