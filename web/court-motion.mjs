const runway = document.querySelector(".court-runway");
const scene = runway.querySelector(".court-scene");
const stages = [...scene.querySelectorAll(".court-story details")];
const desktopMotion = matchMedia("(min-width: 1000px) and (min-height: 740px) and (prefers-reduced-motion: no-preference)");

let stickyTop = 0;
let travel = 0;
let currentStage = -1;
let frame = 0;
let userControlled = false;

function renderStage() {
  frame = 0;
  if (!travel || userControlled) return;

  const distance = Math.max(0, stickyTop - runway.getBoundingClientRect().top);
  const index = Math.min(stages.length - 1, Math.floor(distance * stages.length / travel));
  if (index === currentStage) return;

  currentStage = index;
  stages.forEach((stage, stageIndex) => { stage.open = stageIndex === index; });
}

function scheduleStage() {
  if (travel && !userControlled && !frame) frame = requestAnimationFrame(renderStage);
}

function measureRunway() {
  const supportsStaging = desktopMotion.matches && scene.offsetHeight <= innerHeight - 120;
  runway.classList.toggle("is-staged", supportsStaging);
  travel = supportsStaging ? runway.clientHeight - scene.offsetHeight : 0;

  if (!travel) {
    currentStage = -1;
    return;
  }

  stickyTop = Number.parseFloat(getComputedStyle(scene).top);
  scheduleStage();
}

function takeManualControl(event) {
  if (event.target.closest("summary")) userControlled = true;
}

scene.addEventListener("focusin", takeManualControl);
scene.addEventListener("click", takeManualControl);
desktopMotion.addEventListener("change", measureRunway);
addEventListener("scroll", scheduleStage, { passive: true });
addEventListener("resize", measureRunway);
const sceneResize = new ResizeObserver(measureRunway);
sceneResize.observe(scene);
measureRunway();
