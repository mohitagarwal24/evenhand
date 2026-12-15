import { MIN_FUNDING, OBSERVER_REWARD, gnot, isAddress, qeval, queryJSON, toUgnot } from "../lib/chain.js";
import { deployment } from "../lib/realms.js";
import { startSite } from "../lib/site.js";
import { call, connect, onWallet, wallet } from "../lib/wallet.js";

const $ = (selector) => document.querySelector(selector);
const encoder = new TextEncoder();
const bytes = (text) => encoder.encode(text).length;
let kind = 1;
let chain = { height: null, secondsPerBlock: null, users: null, markets: null };

const kindNotes = {
  1: "Settles itself. Anyone who sees the condition met before close settles YES and earns a 0.1 GNOT reward. If close passes first, it settles NO.",
  2: "For questions about the world. After close, anyone proposes YES or NO with a bond. A different address can match the bond, which opens a court case decided by recused jurors.",
};

function pad(value) { return String(value).padStart(2, "0"); }
function localInput(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function loadChain() {
  try {
    const status = await (await fetch(new URL("/status", deployment.rpc))).json();
    const height = Number(status.result.sync_info.latest_block_height);
    const time = Date.parse(status.result.sync_info.latest_block_time);
    chain.height = height;
    const back = Math.max(1, height - 5000);
    const block = await (await fetch(new URL(`/block?height=${back}`, deployment.rpc))).json();
    const before = Date.parse(block.result.block.header.time);
    if (height > back && time > before) chain.secondsPerBlock = (time - before) / 1000 / (height - back);
  } catch { /* Hints stay generic without the RPC. */ }
  try { chain.users = (await qeval(deployment.users, "GetReadonlyAddrStore().Size()"))[0]; } catch { /* ignore */ }
  try { chain.markets = (await queryJSON(`${deployment.realm}.StatsJSON()`)).markets; } catch { /* ignore */ }
  try {
    if (deployment.courtRealm) {
      const [count] = await qeval(deployment.courtRealm, "registry.Size()");
      $("#juror-count").textContent = `${count} juror${count === 1 ? " is" : "s are"} registered in the court now. Only jurors registered before your market opens can serve on its case, and every trader, the proposer and the challenger are recused. Set the quorum with that in mind.`;
    }
  } catch { $("#juror-count").textContent = "Only jurors registered before your market opens can serve on its case."; }
  updateFact();
}

function setKind(next) {
  kind = next;
  for (const choice of document.querySelectorAll("[data-kind]")) choice.setAttribute("aria-pressed", String(Number(choice.dataset.kind) === kind));
  $("#kind-note").textContent = kindNotes[kind];
  $("#fact-panel").hidden = kind !== 1;
  $("#jury-panel").hidden = kind !== 2;
  update();
}

function updateFact() {
  const fact = Number($("#fact-kind").value);
  const targetRow = $("#target-row");
  const thresholdRow = $("#threshold-row");
  targetRow.hidden = fact !== 3 && fact !== 4;
  thresholdRow.hidden = fact === 4;
  $("#target-label").textContent = fact === 3 ? "Address to watch" : "Earlier market number";
  $("#fact-target").placeholder = fact === 3 ? "g1…" : chain.markets ? `1 to ${chain.markets}` : "1";
  $("#threshold-unit").textContent = fact === 3 ? "GNOT" : fact === 2 ? "block" : "users";
  $("#threshold-label").textContent = fact === 3 ? "Balance at least" : fact === 2 ? "Block height at least" : "Registered users at least";
  let hint = "";
  if (fact === 2 && chain.height) {
    hint = `Current height ${chain.height.toLocaleString()}`;
    const target = Number($("#fact-threshold").value.replace(/[, _]/g, ""));
    if (chain.secondsPerBlock) {
      hint += ` · about ${chain.secondsPerBlock.toFixed(2)} s per block`;
      if (target > chain.height) {
        const eta = new Date(Date.now() + (target - chain.height) * chain.secondsPerBlock * 1000);
        hint += ` · reached around ${eta.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`;
      }
    }
  }
  if (fact === 1 && chain.users !== null) hint = `${chain.users.toLocaleString()} names are registered now.`;
  $("#threshold-hint").textContent = hint;
  update();
}

function hours(selector) {
  return Math.round(Number($(selector).value) * 3600);
}

function collect() {
  const errors = [];
  const question = $("#question").value.trim();
  const rules = $("#rules").value.trim();
  if (!question) errors.push("Add a question.");
  else if (bytes(question) > 240) errors.push("The question is over 240 bytes.");
  if (!rules) errors.push("Add resolution rules.");
  else if (bytes(rules) > 2048) errors.push("The rules are over 2048 bytes.");
  const closeAt = Math.floor(new Date($("#close-at").value).getTime() / 1000);
  const t = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(closeAt) || closeAt < t + 180) errors.push("Close at least 3 minutes from now.");
  else if (closeAt > t + 30 * 86400 - 300) errors.push("Close within 30 days.");
  const p0 = Number($("#start-price").value) * 100;
  const funding = toUgnot($("#funding").value || 0);
  if (!(funding >= MIN_FUNDING)) errors.push("Fund the pool with at least 1 GNOT.");

  let func;
  let args;
  let send = funding;
  if (kind === 1) {
    const fact = Number($("#fact-kind").value);
    let target = "";
    let threshold = 0;
    if (fact === 4) {
      target = $("#fact-target").value.trim();
      if (!/^\d+$/.test(target) || Number(target) < 1 || (chain.markets && Number(target) > chain.markets)) errors.push("Enter an existing market number.");
    } else {
      const raw = $("#fact-threshold").value.replace(/[, _]/g, "");
      threshold = fact === 3 ? toUgnot(raw) : Number(raw);
      if (!(threshold > 0) || !Number.isSafeInteger(threshold)) errors.push("Enter a positive threshold.");
      if (fact === 3) {
        target = $("#fact-target").value.trim();
        if (!isAddress(target)) errors.push("Enter a valid g1 address.");
      }
      if (fact === 2 && chain.height && threshold <= chain.height) errors.push("The block height has already passed that number.");
    }
    func = "CreateFactMarket";
    args = [question, rules, fact, target, threshold, closeAt, p0];
    send += OBSERVER_REWARD;
  } else {
    const windows = ["#propose-hours", "#challenge-hours", "#commit-hours", "#reveal-hours"].map(hours);
    if (windows.some((value) => !(value >= 60 && value <= 30 * 86400))) errors.push("Each window must be between 1 minute and 30 days.");
    const quorum = Number($("#quorum").value);
    if (!Number.isInteger(quorum) || quorum < 2 || quorum > 32) errors.push("Quorum must be between 2 and 32.");
    const bond = toUgnot($("#bond").value || 0);
    if (!(bond > 0)) errors.push("Set a positive bond.");
    func = "CreateJuryMarket";
    args = [question, rules, closeAt, p0, ...windows, quorum, bond];
  }
  return { errors, func, args, send, funding };
}

function update() {
  $("#question-count").textContent = `${bytes($("#question").value)}/240`;
  $("#rules-count").textContent = `${bytes($("#rules").value)}/2048`;
  $("#start-price-out").textContent = `${$("#start-price").value}%`;
  const closeAt = new Date($("#close-at").value);
  $("#close-hint").textContent = Number.isNaN(closeAt.getTime()) ? "" : `Your local time · ${closeAt.toUTCString().replace("GMT", "UTC")}`;
  const { send, funding } = collect();
  const summary = $("#create-summary");
  summary.replaceChildren();
  const rows = [["Pool funding", gnot(funding || 0, 6)]];
  if (kind === 1) rows.push(["Observer reward", gnot(OBSERVER_REWARD, 6)]);
  rows.push(["You send", gnot(send || 0, 6)]);
  for (const [label, value] of rows) {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = value;
    if (label === "You send") dd.className = "quote-main";
    summary.append(dt, dd);
  }
  if (wallet.balance !== null && send > wallet.balance) {
    const note = document.createElement("dd");
    note.className = "quote-status";
    note.dataset.tone = "error";
    note.textContent = `Your wallet holds ${gnot(wallet.balance, 4)}. Fees need a little more.`;
    summary.append(note);
  }
  $("#create-submit").textContent = wallet.address ? "Open the market" : "Connect wallet";
}

async function submit(event) {
  event.preventDefault();
  if (!wallet.address) {
    try { await connect(); } catch { /* The wallet module explains. */ }
    return;
  }
  const { errors, func, args, send } = collect();
  $("#create-error").textContent = errors.join(" ");
  if (errors.length) return;
  const submitButton = $("#create-submit");
  submitButton.disabled = true;
  try {
    const before = chain.markets ?? (await queryJSON(`${deployment.realm}.StatsJSON()`).catch(() => ({ markets: 0 }))).markets;
    const { result } = await call({ pkg: deployment.realm, func, args, send, label: "Open market" });
    let id = Number(result?.[0]);
    if (!id) {
      const stats = await queryJSON(`${deployment.realm}.StatsJSON()`).catch(() => null);
      id = stats && stats.markets > before ? stats.markets : 0;
    }
    location.href = id ? `/market?id=${id}` : "/markets#board";
  } catch {
    submitButton.disabled = false;
  }
}

const close = new Date(Date.now() + 7 * 86400 * 1000);
close.setMinutes(0, 0, 0);
$("#close-at").value = localInput(close);
$("#close-at").min = localInput(new Date(Date.now() + 3 * 60 * 1000));
$("#close-at").max = localInput(new Date(Date.now() + 29 * 86400 * 1000));

for (const choice of document.querySelectorAll("[data-kind]")) choice.addEventListener("click", () => setKind(Number(choice.dataset.kind)));
$("#fact-kind").addEventListener("change", updateFact);
$("#fact-threshold").addEventListener("input", updateFact);
$("#create-form").addEventListener("input", update);
$("#create-form").addEventListener("submit", submit);
onWallet(update);
if (new URLSearchParams(location.search).get("kind") === "jury") setKind(2);
else setKind(1);
startSite();
loadChain();
