import { connectCaseReplay } from "./court-motion.mjs";

export function connectScrollMotion({ heroHandoff, marketRule, caseTrack, pricingChart, pricingControls, setPricingTrace }) {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let frame = 0;
  let trace = 1;
  let rule = 1;
  let handoff = 1;
  let pricingInUse = false;

  const updateCaseReplay = connectCaseReplay(caseTrack);
  const layoutObserver = typeof ResizeObserver === "function" ? new ResizeObserver(queueUpdate) : null;

  function updateTrace(progress) {
    if (trace === progress) return;
    trace = progress;
    setPricingTrace(progress);
  }

  function progressThrough(y, depth, viewport) {
    return Math.max(0, Math.min(1, (viewport * .98 - y) / Math.min(depth, viewport * .4)));
  }

  function update() {
    frame = 0;
    const viewport = innerHeight || 1;
    const nextHandoff = progressThrough(heroHandoff.getBoundingClientRect().top, 240, viewport);
    if (handoff !== nextHandoff) {
      handoff = nextHandoff;
      heroHandoff.style.setProperty("--handoff-progress", handoff);
    }
    const ruleTop = marketRule.getBoundingClientRect().top;
    const pricingBox = pricingChart.getBoundingClientRect();
    const nextRule = progressThrough(ruleTop, 160, viewport);
    if (rule !== nextRule) {
      rule = nextRule;
      marketRule.style.setProperty("--market-progress", rule);
    }
    updateCaseReplay(viewport);
    updateTrace(pricingInUse ? 1 : progressThrough(pricingBox.top, Math.max(150, pricingBox.height * .95), viewport));
  }

  function queueUpdate() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function applyPreference() {
    if (reducedMotion.matches) {
      removeEventListener("scroll", queueUpdate);
      removeEventListener("resize", queueUpdate);
      cancelAnimationFrame(frame);
      frame = 0;
      updateCaseReplay(0);
      layoutObserver?.disconnect();
      heroHandoff.style.removeProperty("--handoff-progress");
      handoff = 1;
      marketRule.style.removeProperty("--market-progress");
      rule = 1;
      updateTrace(1);
      return;
    }

    layoutObserver?.observe(document.body);
    addEventListener("scroll", queueUpdate, { passive: true });
    addEventListener("resize", queueUpdate);
    update();
  }

  for (const control of pricingControls) {
    control.addEventListener("focus", () => {
      pricingInUse = true;
      updateTrace(1);
    });
  }

  reducedMotion.addEventListener("change", applyPreference);
  applyPreference();
}
