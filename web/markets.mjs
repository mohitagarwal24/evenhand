import { deployment } from "./realms.mjs";

const board = document.querySelector("#markets");
const status = document.querySelector("#live-status");
const note = document.querySelector("#market-note");
const table = document.querySelector("#market-table");
const list = document.querySelector("#market-list");
const empty = document.querySelector("#market-empty");
const loading = document.querySelector("#market-loading");
const outcomes = [null, "YES", "NO", "INVALID"];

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
  const state = node("td", record.phase, "market-state");
  if (record.demo === true) state.append(node("span", "Demo", "demo-label"));
  const result = outcomes[record.res] ?? `${(record.priceBps / 100).toFixed(2)}% YES`;

  row.append(
    title,
    node("td", record.kind === 1 ? "Chain fact" : "Jury", "settlement"),
    state,
    node("td", result, "market-result"),
  );
  return row;
}

async function loadMarkets() {
  const { network, realm, rpc } = deployment;
  showState("loading", `${network} · Loading`);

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
