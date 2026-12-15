import { queryJSON } from "./chain.js";
import { deployment } from "./realms.js";

export { queryJSON };

const outcomes = [null, "YES", "NO", "INVALID"];
const YES = 0;
const NO = 1;
const casePhases = new Map([
  ["Commit", { action: "Eligible jurors can commit a vote", deadline: "commitEnd" }],
  ["Reveal", { action: "Jurors can reveal their votes and reasons", deadline: "revealEnd" }],
  ["Awaiting finalization", { action: "Anyone can finalize the case on-chain" }],
  ["Finalized", {}],
]);
const deadlineFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "medium", timeZone: "UTC" });

function node(tag, text, className) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

function revealedReasons(votes) {
  if (!Array.isArray(votes)) return [];
  if (votes.length === 0) return [node("p", "No votes have been revealed.")];
  const reasons = document.createElement("ul");
  for (const entry of votes) {
    if (entry?.revealed === false || !Number.isInteger(entry?.vote) || !outcomes[entry.vote] ||
        typeof entry.reason !== "string" || !entry.reason.trim()) continue;
    const reason = document.createElement("li");
    reason.append(node("strong", outcomes[entry.vote]), " · ", node("bdi", entry.reason));
    reasons.append(reason);
  }
  if (reasons.childElementCount === 0) return [];
  return [node("p", "Revealed votes", "market-case-label"), reasons];
}

function casePreview(record) {
  const { action, deadline } = casePhases.get(record.phase);
  const preview = [];
  if (action) {
    const next = node("p", `${action}.`);
    const timestamp = deadline && record[deadline];
    if (Number.isSafeInteger(timestamp) && timestamp > 0) {
      const date = new Date(timestamp * 1000);
      if (!Number.isNaN(date.getTime())) {
        const time = node("time", `${deadlineFormat.format(date)} UTC`);
        time.dateTime = date.toISOString();
        next.replaceChildren(`${action} by `, time, ".");
      }
    }
    preview.push(next);
  }
  if (record.phase === "Finalized") {
    if (!Number.isInteger(record.ruling) || !outcomes[record.ruling]) throw new Error("Unexpected court ruling");
    const qualification = record.decisive === false ? " (inconclusive)" : "";
    preview.push(node("p", `Ruling · ${outcomes[record.ruling]}${qualification}`, "market-case-label"));
  }
  if (record.phase !== "Commit") preview.push(...revealedReasons(record.votes));
  return preview;
}

function caseDetails({ caseId, rulesHash }) {
  const details = document.createElement("details");
  details.className = "market-case";
  const summary = node("summary", "Case details", "market-case-summary");
  summary.setAttribute("aria-label", `Case details for Court case ${caseId}`);
  const content = document.createElement("div");
  content.className = "market-case-content";
  const message = document.createElement("p");
  message.setAttribute("role", "status");
  message.className = "market-case-label";
  const preview = document.createElement("div");
  content.append(message, preview);
  details.append(summary, content);

  let pending = false;
  details.addEventListener("toggle", async () => {
    if (!details.open || pending) return;
    pending = true;
    message.textContent = "Loading court case…";
    preview.replaceChildren();
    try {
      const record = await queryJSON(`${deployment.courtRealm}.CaseJSON(${caseId})`);
      if (record?.id !== caseId || record.rulesHash !== rulesHash ||
          record.opener !== deployment.realm || !casePhases.has(record.phase)) {
        throw new Error("Unexpected court case");
      }
      preview.replaceChildren(...casePreview(record));
      message.textContent = `Court phase · ${record.phase}`;
    } catch {
      message.textContent = "Case preview unavailable.";
    } finally {
      pending = false;
    }
  });
  return details;
}

function tradeLink(id, side) {
  const link = node("a", side === YES ? "Buy YES" : "Buy NO", "trade-link");
  link.href = `/market?id=${id}&side=${side}`;
  link.setAttribute("aria-label", `${link.textContent} on market ${id}`);
  return link;
}

function marketRow(record) {
  if (!Number.isSafeInteger(record.id) || record.id < 1 || typeof record.question !== "string" ||
      typeof record.phase !== "string" || ![1, 2].includes(record.kind) ||
      !Number.isInteger(record.res) || record.res < 0 || record.res >= outcomes.length ||
      !Number.isInteger(record.priceBps) || record.priceBps < 0 || record.priceBps > 10_000) {
    throw new Error("Unexpected market record");
  }

  const row = document.createElement("tr");
  const title = document.createElement("th");
  title.scope = "row";
  const question = record.demo === true ? record.question.replace(/^\[DEMO\] /, "") : record.question;
  const link = node("a", question);
  link.href = `/market?id=${record.id}`;
  title.append(link);
  const settlement = node("td", record.kind === 1 ? "Chain fact" : "Jury", "settlement");
  if (record.kind === 2 && Number.isSafeInteger(record.caseId) && record.caseId > 0 && deployment.court) {
    const caseLink = node("a", `Court case ${record.caseId}`, "market-case-link");
    caseLink.href = `/jury#case-${record.caseId}`;
    settlement.append(caseLink);
    if (typeof record.rulesHash === "string" && /^[a-f0-9]{64}$/i.test(record.rulesHash)) {
      link.id = `market-question-${record.id}`;
      title.setAttribute("aria-labelledby", link.id);
      title.append(caseDetails(record));
    }
  }
  const state = node("td", record.phase, "market-state");
  if (record.demo === true) state.append(node("span", "Walkthrough", "demo-label"));
  const result = node("td", outcomes[record.res] ?? `${(record.priceBps / 100).toFixed(1)}% YES`, "market-result");
  if (record.phase === "Open") {
    const trade = node("span", "", "trade-links");
    trade.append(tradeLink(record.id, YES), tradeLink(record.id, NO));
    result.append(trade);
  }
  row.append(title, settlement, state, result);
  return row;
}

export function connectBoard(board) {
  const status = board.querySelector("#live-status");
  const note = board.querySelector("#market-note");
  const table = board.querySelector("#market-table");
  const list = board.querySelector("#market-list");
  const empty = board.querySelector("#market-empty");
  const loading = board.querySelector("#market-loading");
  const failed = board.querySelector("#market-error");

  function showState(state, label, explanation = "") {
    board.dataset.state = state;
    table.hidden = state !== "ready";
    empty.hidden = state !== "empty";
    loading.hidden = state !== "loading";
    failed.hidden = state !== "error";
    note.textContent = explanation;
    note.hidden = !explanation;
    status.textContent = label;
  }

  const { network, realm } = deployment;
  async function load() {
    if (!deployment.valid) {
      showState("error", "Invalid realm", "The realm path in the link is invalid.");
      return;
    }
    showState("loading", `${network} · Loading`);
    try {
      const records = await queryJSON(`${realm}.MarketsJSON(0,20)`);
      if (!Array.isArray(records)) throw new Error("Unexpected market list");
      if (records.length === 0) {
        showState("empty", `${network} · No markets yet`);
        return;
      }
      const rank = (record) => (record.phase === "Open" ? 0 : record.res ? 2 : 1);
      records.sort((a, b) => rank(a) - rank(b) || b.id - a.id);
      list.replaceChildren(...records.map(marketRow));
      const open = records.filter((record) => record.phase === "Open").length;
      const parts = [open ? `${open} open for trading. Pick a market to trade from your wallet.` : "No market is open for trading right now."];
      if (records.some((record) => record.demo === true)) parts.push("Rows marked Walkthrough were opened for the recorded walkthrough.");
      showState("ready", `${network} · Live realm data`, parts.join(" "));
    } catch {
      showState("error", `${network} · Unreachable`, "");
    }
  }
  board.querySelector("#market-retry")?.addEventListener("click", load);
  load();
}

export async function loadStats() {
  const tiles = document.querySelectorAll('[data-stat="settled"]');
  if (!tiles.length || !deployment.valid) return;
  try {
    const { markets, settled } = await queryJSON(`${deployment.realm}.StatsJSON()`);
    if (!Number.isSafeInteger(markets) || !Number.isSafeInteger(settled) || markets < 1 || settled > markets) return;
    for (const tile of tiles) {
      tile.dataset.final = `${settled}/${markets}`;
      tile.textContent = tile.dataset.final;
    }
  } catch {
    // The recorded value stays in place.
  }
}

export async function loadCases() {
  if (!deployment.valid || !deployment.courtRealm) return null;
  try {
    const cases = await queryJSON(`${deployment.courtRealm}.CasesJSON(0,50)`);
    return Array.isArray(cases) ? cases : null;
  } catch {
    return null;
  }
}
