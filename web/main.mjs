import { drawChart } from "./charts.mjs";
import { lossRates, normalCDF, quantile } from "./model.mjs";
import { connectScrollMotion } from "./motion.mjs";

const modelProbability = document.querySelector("#model-probability");
const probability = document.querySelector("#probability");
const remaining = document.querySelector("#remaining");
const probabilityChart = document.querySelector("#probability-chart");
const lossChart = document.querySelector("#loss-chart");
let pricingPlot;
let pricingTrace = 1;
const outputs = Object.fromEntries(
  [...document.querySelectorAll("output")].map((output) => [output.id, output]),
);

const probabilityRange = [-2.5, 2.5];
const pricingRange = [0.02, 0.98];
const probabilityCurve = Array.from({ length: 101 }, (_, index) => {
  const z = probabilityRange[0] + index * (probabilityRange[1] - probabilityRange[0]) / 100;
  return [z, normalCDF(z)];
});

function renderProbability() {
  const p = Number(modelProbability.value) / 100;
  outputs["model-probability-label"].value = `${modelProbability.value}%`;
  drawChart(probabilityChart, {
    theme: "probability",
    xRange: probabilityRange,
    yRange: [0, 1],
    xTicks: [[-2, "−2"], [-1, "−1"], [0, "0"], [1, "+1"], [2, "+2"]],
    yTicks: [[0, "0%"], [0.25, "25%"], [0.5, "50%"], [0.75, "75%"], [1, "100%"]],
    lines: [{ points: probabilityCurve, selected: p, color: "#9aafff" }],
    activeX: quantile(p),
  });
}

function renderPricing() {
  const p = Number(probability.value) / 100;
  const time = Number(remaining.value) / 100;
  outputs["probability-label"].value = `${probability.value}%`;
  outputs["remaining-label"].value = `${remaining.value}%`;
  const selected = lossRates(p, time);
  outputs["pm-rate"].value = asPercent(selected.pm);
  outputs["cp-rate"].value = asPercent(selected.cp);

  const lines = [
    { points: [], selected: selected.pm, color: "#283dc8" },
    { points: [], selected: selected.cp, color: "#5a617a", dashes: [5, 4] },
  ];
  let maxLoss = 0;
  for (let index = 0; index <= 96; index++) {
    const odds = pricingRange[0] + index / 100;
    const rates = lossRates(odds, time);
    lines[0].points.push([odds, rates.pm]);
    lines[1].points.push([odds, rates.cp]);
    maxLoss = Math.max(maxLoss, rates.pm, rates.cp);
  }

  const ceiling = Math.ceil(maxLoss * 400) / 400;
  pricingPlot = {
    theme: "loss",
    xRange: pricingRange,
    yRange: [0, ceiling],
    xTicks: [[0.1, "10%"], [0.3, "30%"], [0.5, "50%"], [0.7, "70%"], [0.9, "90%"]],
    yTicks: [[0, "0%"], [ceiling / 2, asPercent(ceiling / 2)], [ceiling, asPercent(ceiling)]],
    lines,
    activeX: p,
  };
  drawPricing();
}

function drawPricing() {
  if (pricingPlot) drawChart(lossChart, { ...pricingPlot, trace: pricingTrace });
}

function asPercent(value) {
  return `${(value * 100).toFixed(2)}%`;
}

for (const [input, linked] of [[modelProbability, probability], [probability, modelProbability]]) {
  input.addEventListener("input", () => {
    linked.value = input.value;
    renderProbability();
    renderPricing();
  });
}
remaining.addEventListener("input", renderPricing);

document.body.classList.add("charts-ready");
const resize = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    if (target === probabilityChart) renderProbability();
    if (target === lossChart) drawPricing();
  }
});
resize.observe(probabilityChart);
resize.observe(lossChart);
connectScrollMotion({
  heroHandoff: document.querySelector(".hero-handoff"),
  marketRule: document.querySelector(".market-rule"),
  caseTrack: document.querySelector(".case-track"),
  pricingChart: lossChart,
  pricingControls: [probability, remaining],
  setPricingTrace(trace) {
    pricingTrace = trace;
    drawPricing();
  },
});
renderPricing();
document.fonts.ready.then(() => {
  renderProbability();
  drawPricing();
});
