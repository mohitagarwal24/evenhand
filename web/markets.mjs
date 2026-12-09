import { deployment } from "./realms.mjs";

const board = document.querySelector("#markets");
const status = document.querySelector("#live-status");
const note = document.querySelector("#market-note");
const table = document.querySelector("#market-table");
const list = document.querySelector("#market-list");
const empty = document.querySelector("#market-empty");
const loading = document.querySelector("#market-loading");
const outcomes = [null, "YES", "NO", "INVALID"];
const casePhases = new Map([
  ["Commit", { action: "Eligible jurors can commit a vote", deadline: "commitEnd" }],
  ["Reveal", { action: "Jurors can reveal their votes and reasons", deadline: "revealEnd" }],
  ["Awaiting finalization", { action: "Anyone can finalize the case on-chain" }],
  ["Finalized", {}],
]);
const deadlineFormat = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "medium",
  timeZone: "UTC",
});

function showState(state, label, explanation = "") {
  board.dataset.state = state;
  table.hidden = state === "empty" || state === "loading";
  empty.hidden = state !== "empty";
  loading.hidden = state !== "loading";
  note.textContent = explanation;
  note.hidden = !explanation;
  status.textContent = label;
}

function node(tag, text, className) {
  const item = document.createElement(tag);
  item.textContent = text;
  if (className) item.className = className;
  return item;
}

async function queryJSON(expression) {
  const bytes = new TextEncoder().encode(expression);
  const data = "0x" + Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  const url = new URL("/abci_query", deployment.rpc);
  url.search = new URLSearchParams({ path: '"vm/qeval"', data });
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error("RPC offline");
  const payload = (await response.json()).result?.response?.ResponseBase;
  if (payload?.Error || !payload?.Data) throw new Error("Realm unavailable");
  const decoded = new TextDecoder().decode(Uint8Array.from(atob(payload.Data), (character) => character.charCodeAt(0)));
  if (!decoded.startsWith("(") || !decoded.endsWith(" string)")) throw new Error("Unexpected query type");
  const json = JSON.parse(decoded.slice(1, -8));
  if (typeof json !== "string") throw new Error("Unexpected query value");
  return JSON.parse(json);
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
  link.href = `${deployment.markets}:m/${record.id}`;
  title.append(link);
  const settlement = node("td", record.kind === 1 ? "Chain fact" : "Jury", "settlement");
  if (record.kind === 2 && Number.isSafeInteger(record.caseId) && record.caseId > 0 && deployment.court) {
    const caseLink = node("a", `Court case ${record.caseId}`, "market-case-link");
    caseLink.href = `${deployment.court}:case/${record.caseId}`;
    settlement.append(caseLink);
    if (typeof record.rulesHash === "string" && /^[a-f0-9]{64}$/i.test(record.rulesHash)) {
      link.id = `market-question-${record.id}`;
      title.setAttribute("aria-labelledby", link.id);
      title.append(caseDetails(record));
    }
  }
  const state = node("td", record.phase, "market-state");
  if (record.demo === true) state.append(node("span", "Demo", "demo-label"));
  const result = outcomes[record.res] ?? `${(record.priceBps / 100).toFixed(2)}% YES`;

  row.append(
    title,
    settlement,
    state,
    node("td", result, "market-result"),
  );
  return row;
}

async function loadMarkets() {
  const { network, realm } = deployment;
  showState("loading", `${network} · Loading`);

  try {
    const records = await queryJSON(`${realm}.MarketsJSON(0,6)`);
    if (!Array.isArray(records)) throw new Error("Unexpected market list");

    if (records.length === 0) {
      showState("empty", `${network} · Empty`);
      return;
    }

    list.replaceChildren(...records.map(marketRow));
    const explanation = records.some((record) => record.demo === true)
      ? "Rows marked Demo were created for a walkthrough."
      : "Showing up to six recent markets.";
    showState("ready", `${network} · Realm data`, explanation);
  } catch {
    showState("fallback", "Fallback samples", `Couldn’t load ${network} markets. These prices and outcomes are illustrative.`);
  }
}

if (deployment.valid) {
  loadMarkets();
} else {
  showState("fallback", "Fallback samples", "The realm URL is invalid. These prices and outcomes are illustrative.");
}
