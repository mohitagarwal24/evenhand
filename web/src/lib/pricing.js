import { drawChart } from "./charts.js";
import { lossRates, normalCDF, quantile } from "./model.js";

const probabilityRange = [-2.5, 2.5];
const pricingRange = [0.02, 0.98];
const probabilityCurve = Array.from({ length: 101 }, (_, index) => {
  const z = probabilityRange[0] + index * (probabilityRange[1] - probabilityRange[0]) / 100;
  return [z, normalCDF(z)];
});
const asPercent = (value) => `${(value * 100).toFixed(2)}%`;

/** Returns a setter for the loss chart's drawn fraction, used for the scroll reveal. */
export function connectPricing(root) {
  const modelProbability = root.querySelector("#model-probability");
  const probability = root.querySelector("#probability");
  const remaining = root.querySelector("#remaining");
  const probabilityChart = root.querySelector("#probability-chart");
  const lossChart = root.querySelector("#loss-chart");
  const outputs = Object.fromEntries([...root.querySelectorAll("output")].map((output) => [output.id, output]));
  let plot;
  let trace = 1;

  function renderProbability() {
    const p = Number(modelProbability.value) / 100;
    outputs["model-probability-label"].value = `${modelProbability.value}%`;
    drawChart(probabilityChart, {
      theme: "probability",
      xRange: probabilityRange,
      yRange: [0, 1],
      xTicks: [[-2, "−2"], [-1, "−1"], [0, "0"], [1, "+1"], [2, "+2"]],
      yTicks: [[0, "0%"], [0.25, "25%"], [0.5, "50%"], [0.75, "75%"], [1, "100%"]],
      lines: [{ points: probabilityCurve, selected: p, color: "#8fb4ff" }],
      activeX: quantile(p),
    });
  }

  function drawLoss() {
    if (plot) drawChart(lossChart, { ...plot, trace });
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
      { points: [], selected: selected.pm, color: "#8fb4ff" },
      { points: [], selected: selected.cp, color: "#8a9096", dashes: [5, 4] },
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
    plot = {
      theme: "loss",
      xRange: pricingRange,
      yRange: [0, ceiling],
      xTicks: [[0.1, "10%"], [0.3, "30%"], [0.5, "50%"], [0.7, "70%"], [0.9, "90%"]],
      yTicks: [[0, "0%"], [ceiling / 2, asPercent(ceiling / 2)], [ceiling, asPercent(ceiling)]],
      lines,
      activeX: p,
    };
    drawLoss();
  }

  for (const [input, linked] of [[modelProbability, probability], [probability, modelProbability]]) {
    input.addEventListener("input", () => {
      linked.value = input.value;
      trace = 1;
      renderProbability();
      renderPricing();
    });
  }
  remaining.addEventListener("input", () => {
    trace = 1;
    renderPricing();
  });
  for (const input of [probability, remaining]) input.addEventListener("focus", () => {
    trace = 1;
    drawLoss();
  });

  document.body.classList.add("charts-ready");
  const resize = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      if (target === probabilityChart) renderProbability();
      if (target === lossChart) drawLoss();
    }
  });
  resize.observe(probabilityChart);
  resize.observe(lossChart);
  renderPricing();
  document.fonts.ready.then(() => {
    renderProbability();
    drawLoss();
  });

  return (value) => {
    trace = value;
    drawLoss();
  };
}
