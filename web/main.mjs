import { drawChart } from "./charts.mjs";
import { lossRates, normalCDF, quantile } from "./model.mjs";
import { connectScrollMotion } from "./motion.mjs";

const heroProbability = document.querySelector("#hero-probability");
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
  const p = Number(heroProbability.value) / 100;
  outputs["hero-probability-label"].value = `${heroProbability.value}%`;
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

for (const [input, linked] of [[heroProbability, probability], [probability, heroProbability]]) {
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
  caseFile: document.querySelector(".case-file"),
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

// Pass ?local to use gnodev or ?realm=gno.land/r/... for a deployed Onyx realm.
const params = new URLSearchParams(location.search);
const local = params.has("local");
const realm = params.get("realm") ?? (local ? "gno.land/r/evenhand/markets" : "");
const realmPattern = /^gno\.land\/r\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+$/;

function node(tag, text, className) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

function marketRow(record, app) {
  if (!Number.isSafeInteger(record.id) || typeof record.question !== "string") {
    throw new Error("Unexpected market record");
  }

  const row = document.createElement("tr");
  const title = document.createElement("th");
  title.scope = "row";
  const link = node("a", record.question);
  link.href = `${app}${realm.slice("gno.land".length)}:m/${record.id}`;
  title.append(link);
  const result = record.res ? ["", "YES", "NO", "INVALID"][record.res] : `${asPercent(record.priceBps / 10_000)} YES`;

  row.append(
    title,
    node("td", record.kind === 1 ? "Chain fact" : "Jury", "settlement"),
    node("td", `${record.demo ? "Demo · " : ""}${record.phase}`, "market-state"),
    node("td", result, "market-result"),
  );
  return row;
}

async function loadMarkets() {
  const status = document.querySelector("#live-status");
  const note = document.querySelector("#market-note");
  const list = document.querySelector("#market-list");
  const rpc = local ? "http://127.0.0.1:26657" : "https://rpc.onyx.testnets.gno.land";
  const app = local ? "http://127.0.0.1:8888" : "https://onyx.testnets.gno.land";
  const network = local ? "Local gnodev" : "Onyx testnet";
  status.textContent = "Sample data · connecting";

  try {
    const bytes = new TextEncoder().encode(`${realm}.MarketsJSON(0,6)`);
    const data = "0x" + Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    const url = new URL("/abci_query", rpc);
    url.search = new URLSearchParams({ path: '"vm/qeval"', data });
    const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error("RPC offline");
    const payload = (await response.json()).result?.response?.ResponseBase;
    if (payload?.Error || !payload?.Data) throw new Error("Realm unavailable");
    const decoded = new TextDecoder().decode(Uint8Array.from(atob(payload.Data), (character) => character.charCodeAt(0)));
    if (!decoded.startsWith("(") || !decoded.endsWith(" string)")) throw new Error("Unexpected query type");
    const records = JSON.parse(JSON.parse(decoded.slice(1, -8)));
    if (!Array.isArray(records)) throw new Error("Unexpected market list");

    const rows = records.map((record) => marketRow(record, app));
    if (rows.length === 0) {
      const empty = document.createElement("tr");
      const message = node("td", "No markets have opened on this realm.", "table-message");
      message.colSpan = 4;
      empty.append(message);
      rows.push(empty);
    }
    list.replaceChildren(...rows);
    status.textContent = network;
  } catch {
    status.textContent = "Sample data";
    note.textContent = `${network} data is temporarily unavailable.`;
    note.hidden = false;
  }
}

if (realmPattern.test(realm)) loadMarkets();
