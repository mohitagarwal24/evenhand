export function connectCaseReplay(track) {
  const steps = [...track.querySelectorAll("[data-case-step]")];
  let active = "";
  let progress = -1;

  return function updateCaseReplay(viewport) {
    if (!viewport) {
      active = "";
      progress = -1;
      delete track.dataset.caseStep;
      track.style.removeProperty("--case-progress");
      return;
    }

    const readingLine = viewport * .5;
    const positions = steps.map((step) => step.getBoundingClientRect().top);
    const index = positions.findLastIndex((top) => top <= readingLine);
    const nextStep = steps[Math.max(0, index)].dataset.caseStep;
    const distance = positions.at(-1) - positions[0];
    const nextProgress = Math.max(0, Math.min(1, (readingLine - positions[0]) / Math.max(distance, 1)));

    if (active !== nextStep) {
      active = nextStep;
      track.dataset.caseStep = nextStep;
    }
    if (progress !== nextProgress) {
      progress = nextProgress;
      track.style.setProperty("--case-progress", nextProgress);
    }
  };
}
