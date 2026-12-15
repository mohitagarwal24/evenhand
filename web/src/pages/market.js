import { NO, OBSERVER_REWARD, YES, factProgress, gnot, marketTerms, outcomes, position, queryJSON, quoteBuy,
  quoteSell, toUgnot } from "../lib/chain.js";
import { deployment } from "../lib/realms.js";
import { startSite } from "../lib/site.js";
import { call, onWallet, wallet } from "../lib/wallet.js";

const $ = (selector) => document.querySelector(selector);
const query = new URLSearchParams(location.search);
const id = Number(query.get("id"));
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const factLabels = { 1: "Registered Gno.land users at least", 2: "Onyx block height at least", 3: "Address balance at least", 4: "Earlier market settles YES" };

let record = null;
let terms = null;
let held = null;
let caseRecord = null;
let progress = null;
let mode = "buy";
let side = query.get("side") === "1" ? NO : YES;
let busy = false;

const now = () => Math.floor(Date.now() / 1000);
const pct = (bps) => `${(bps / 100).toFixed(1)}%`;
const when = (seconds) => dateFormat.format(new Date(seconds * 1000));
const shares = (value) => Number(value).toLocaleString();

function relative(seconds) {
  const delta = seconds - now();
  const abs = Math.abs(delta);
  const unit = abs >= 86400 ? [86400, "day"] : abs >= 3600 ? [3600, "hour"] : abs >= 60 ? [60, "minute"] : [1, "second"];
  return new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }).format(Math.round(delta / unit[0]), unit[1]);
}

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined && text !== null) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function button(label, className, onClick, disabled = false) {
  const item = node("button", label, `btn ${className}`);
  item.type = "button";
  item.disabled = disabled;
  item.addEventListener("click", onClick);
  return item;
}

async function act(options, trigger) {
  if (busy) return null;
  busy = true;
  if (trigger) trigger.disabled = true;
  try {
    lastQuote = null;
    const result = await call(options);
    await load();
    setTimeout(load, 2000);
    return result;
  } catch {
    return null;
  } finally {
    busy = false;
    if (trigger) trigger.disabled = false;
  }
}

const marketCall = (func, args, label, send = 0) => ({ pkg: deployment.realm, func, args: [id, ...args], send, label });

/* Header, price and terms */

function renderHead() {
  const question = record.demo ? record.question.replace(/^\[DEMO\] /, "") : record.question;
  document.title = `${question} · Evenhand`;
  $("#crumb-id").textContent = `Market #${id}`;
  $("#market-question").textContent = question;
  const chips = [
    node("span", record.phase, `chip ${record.phase === "Open" ? "chip-blue chip-live" : ""}`),
    node("span", record.kind === 1 ? "Chain fact" : "Jury", "chip"),
    node("span", record.res ? `Closed ${when(terms.closes)}` : `Closes ${relative(terms.closes)}`, "chip"),
    node("span", `Volume ${gnot(record.volume)}`, "chip"),
  ];
  if (record.demo) chips.push(node("span", "Walkthrough market", "chip"));
  $("#market-meta").replaceChildren(...chips);
}

function renderPrice() {
  const bps = record.priceBps;
  const settled = record.res !== 0;
  $("#price-title").firstChild.textContent = settled ? "Result " : "YES price ";
  $("#price-value").textContent = settled ? outcomes[record.res] : pct(bps);
  $("#price-caption").textContent = settled ? "Final result" : `NO ${pct(10_000 - bps)}`;
  $("#price-fill").style.width = `${bps / 100}%`;
  $("#price-yes").textContent = `YES ${pct(bps)}`;
  $("#price-no").textContent = `NO ${pct(10_000 - bps)}`;
  $("#price-updated").textContent = `Updated ${new Date().toLocaleTimeString()}`;
  for (const label of document.querySelectorAll("[data-side-price]")) {
    label.textContent = pct(label.dataset.sidePrice === "0" ? bps : 10_000 - bps);
  }

  const chart = $("#price-chart");
  const points = [...record.history];
  if (!settled) points.push({ at: Math.min(now(), terms.closes), bps });
  if (points.length < 2) points.unshift({ at: terms.opens, bps: points[0]?.bps ?? bps });
  const start = points[0].at;
  const span = Math.max(1, points.at(-1).at - start);
  const xy = points.map((point) => [((point.at - start) / span) * 600, 160 - (point.bps / 10_000) * 150 - 5]);
  let line = `M${xy[0][0]},${xy[0][1]}`;
  for (let i = 1; i < xy.length; i++) line += ` H${xy[i][0]} V${xy[i][1]}`;
  chart.innerHTML = `<defs><linearGradient id="price-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#246eec" stop-opacity=".35"/><stop offset="1" stop-color="#246eec" stop-opacity="0"/></linearGradient></defs>
    <line x1="0" x2="600" y1="80" y2="80"/>
    <path class="area" d="${line} V160 H0 Z"/><path class="line" d="${line}"/>`;
  chart.setAttribute("aria-label", `YES price moved from ${pct(points[0].bps)} to ${pct(points.at(-1).bps)}`);
}

function renderTerms() {
  $("#market-rules").textContent = record.rules;
  const rows = [
    ["Market", `#${id}`],
    ["Creator", terms.creator],
    ["Opened", when(terms.opens)],
    ["Closes", when(terms.closes)],
  ];
  if (terms.kind === 1) {
    const target = terms.fact.kind === 3 ? ` · ${terms.fact.target}` : terms.fact.kind === 4 ? ` · market #${terms.fact.target}` : "";
    rows.push(["Condition", `${factLabels[terms.fact.kind]}${terms.fact.kind === 4 ? "" : ` ${shares(terms.fact.threshold)}`}${target}`]);
    rows.push(["Observer reward", gnot(OBSERVER_REWARD)]);
  } else {
    const minutes = (seconds) => (seconds >= 86400 ? `${+(seconds / 86400).toFixed(1)} d` : seconds >= 3600 ? `${+(seconds / 3600).toFixed(1)} h` : `${Math.round(seconds / 60)} min`);
    rows.push(["Bond", gnot(terms.jury.bond)]);
    rows.push(["Windows", `propose ${minutes(terms.jury.propose)} · challenge ${minutes(terms.jury.challenge)} · commit ${minutes(terms.jury.commit)} · reveal ${minutes(terms.jury.reveal)}`]);
    rows.push(["Quorum", `${terms.jury.quorum} jurors`]);
  }
  rows.push(["Funding", gnot(record.lp.funding)]);
  rows.push(["Terms hash", record.rulesHash]);
  const list = $("#market-terms");
  list.replaceChildren();
  for (const [label, value] of rows) list.append(node("dt", label), node("dd", value, label === "Terms hash" || label === "Creator" ? "mono" : ""));
  const source = node("a", `View on ${deployment.network} ↗`);
  source.href = `${deployment.markets}:m/${id}`;
  const cell = node("dd");
  cell.append(source);
  list.append(node("dt", "Source"), cell);
}

/* Settlement */

function row(title, text, action) {
  const item = node("div", undefined, "action-row");
  const copy = node("p");
  copy.append(node("strong", title), text);
  item.append(copy);
  if (action) item.append(action);
  return item;
}

function renderFactSettlement(body) {
  const t = now();
  const { fact } = terms;
  if (record.res) {
    body.append(row(`Settled ${outcomes[record.res]}`, record.res === 1 ? "The condition was observed on-chain before close." : "Close passed without an observation."));
    return;
  }
  const met = fact.kind === 4 ? progress === 1 : progress !== null && progress >= fact.threshold;
  const current = fact.kind === 4 ? (progress === null ? "Checking…" : `Market #${fact.target} is ${progress === 1 ? "settled YES" : "not settled YES"}`)
    : progress === null ? "Checking…" : `${shares(progress)} of ${shares(fact.threshold)}`;
  if (t < terms.closes) {
    body.append(node("p", "Anyone can settle YES by observing the condition before close. The first observer earns the 0.1 GNOT reward."));
    body.append(node("div", undefined, "action-list"));
    body.lastChild.append(row("Condition now", current,
      button(met ? "Observe and settle YES" : "Condition not met yet", "btn-blue btn-sm", (event) => act(marketCall("Observe", [], "Observe"), event.currentTarget), !met)));
  } else {
    body.append(node("p", "The market closed without an observation, so it settles NO. Anyone can finalize it."));
    body.append(node("div", undefined, "action-list"));
    body.lastChild.append(row("Finalize as NO", "The observer reward returns to the creator.",
      button("Finalize NO", "btn-blue btn-sm", (event) => act(marketCall("FinalizeFact", [], "Finalize"), event.currentTarget))));
  }
}

function proposeForm() {
  const form = node("form", undefined, "action-row");
  form.innerHTML = `
    <p><strong>Propose the outcome</strong>Post the ${gnot(terms.jury.bond)} bond with your evidence. If nobody challenges by the end of the window, it stands and the bond comes back.</p>
    <div class="action-form">
      <div class="field-row"><span class="field-label" id="propose-label">Outcome</span>
        <div class="seg" role="group" aria-labelledby="propose-label"><button type="button" data-outcome="1" aria-pressed="true">YES</button><button type="button" data-outcome="2" aria-pressed="false">NO</button></div></div>
      <div class="field-row"><label for="propose-reason">Evidence and reasoning</label>
        <textarea class="input" id="propose-reason" maxlength="1024" required placeholder="Link the source and explain how the rules apply."></textarea></div>
      <button class="btn btn-blue btn-block" type="submit">Propose with ${gnot(terms.jury.bond)} bond</button>
    </div>`;
  let outcome = 1;
  for (const choice of form.querySelectorAll("[data-outcome]")) {
    choice.addEventListener("click", () => {
      outcome = Number(choice.dataset.outcome);
      for (const other of form.querySelectorAll("[data-outcome]")) other.setAttribute("aria-pressed", String(other === choice));
    });
  }
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const reason = form.querySelector("textarea").value.trim();
    if (!reason) return;
    act(marketCall("Propose", [outcome, reason], "Propose", terms.jury.bond), form.querySelector("[type=submit]"));
  });
  return form;
}

function renderJurySettlement(body) {
  const t = now();
  const list = node("div", undefined, "action-list");
  if (record.res) {
    body.append(row(`Settled ${outcomes[record.res]}`, record.caseId ? `Court case #${record.caseId} decided the dispute.` : terms.proposed ? `The unchallenged proposal stood. Reason: ${terms.reason}` : "Nobody proposed an outcome, so it settled INVALID."));
    if (record.caseId) body.append(caseLink());
    return;
  }
  if (t < terms.closes) {
    body.append(node("p", `Trading is open. After close (${when(terms.closes)}), anyone can propose YES or NO with a ${gnot(terms.jury.bond)} bond. A different address can match the bond to send it to the court.`));
    return;
  }
  if (!terms.proposed) {
    if (t < terms.closes + terms.jury.propose) {
      body.append(node("p", `The proposal window ends ${relative(terms.closes + terms.jury.propose)}.`));
      list.append(proposeForm());
    } else {
      body.append(node("p", "No one proposed an outcome in time. Finalizing settles the market INVALID, which pays half a ugnot per share."));
      list.append(row("Finalize as INVALID", "Anyone can submit this.", button("Finalize", "btn-blue btn-sm", (event) => act(marketCall("FinalizeJury", [], "Finalize"), event.currentTarget))));
    }
    body.append(list);
    return;
  }
  const proposal = row(`Proposed ${outcomes[terms.proposed]}`, `${terms.reason} · by ${terms.proposer}`);
  list.append(proposal);
  if (!record.caseId) {
    if (t < terms.challengeEnd) {
      const own = wallet.address === terms.proposer;
      list.append(row("Challenge the proposal", own ? "The proposer can’t challenge their own proposal." : `Match the ${gnot(terms.jury.bond)} bond before ${when(terms.challengeEnd)} to open a court case. Neither side can serve on the jury.`,
        button("Challenge", "btn-white btn-sm", (event) => act(marketCall("Dispute", [], "Challenge", terms.jury.bond), event.currentTarget), own)));
    } else {
      list.append(row("Finalize the proposal", "The challenge window has ended. Finalizing settles the market and returns the proposer’s bond.",
        button("Finalize", "btn-blue btn-sm", (event) => act(marketCall("FinalizeJury", [], "Finalize"), event.currentTarget))));
    }
    body.append(list);
    return;
  }
  const phase = caseRecord?.phase ?? "Loading";
  const ready = phase === "Awaiting finalization" || phase === "Finalized" || t >= terms.hardDeadline;
  list.append(row(`Court case #${record.caseId} · ${phase}`, ready ? "The court has finished. Finalizing pays the ruling, the winning bond and the majority jurors." :
    caseRecord ? `Jurors seal votes until ${when(caseRecord.commitEnd)} and reveal until ${when(caseRecord.revealEnd)}.` : "",
    button("Finalize ruling", "btn-blue btn-sm", (event) => act(marketCall("FinalizeJury", [], "Finalize ruling"), event.currentTarget), !ready)));
  body.append(list, caseLink());
}

function caseLink() {
  const links = node("div", undefined, "actions panel-actions");
  const desk = node("a", "Open the case in the juror desk", "btn btn-ghost btn-sm");
  desk.href = `/jury#case-${record.caseId}`;
  const onyx = node("a", `Court record on ${deployment.network} ↗`, "btn btn-ghost btn-sm");
  onyx.href = `${deployment.court}:case/${record.caseId}`;
  links.append(desk, onyx);
  return links;
}

function renderSettlement() {
  const body = $("#settle-body");
  body.replaceChildren();
  if (terms.kind === 1) renderFactSettlement(body);
  else renderJurySettlement(body);
}

/* Trade */

const tradeOpen = () => record.phase === "Open" && now() < terms.closes;
let quoteTimer;
let quoteSeq = 0;
let lastQuote = null;

function setMode(next) {
  mode = next;
  for (const tab of document.querySelectorAll("[data-mode]")) tab.setAttribute("aria-selected", String(tab.dataset.mode === mode));
  $("#trade-amount-label").textContent = mode === "buy" ? "Amount to spend" : "Shares to sell";
  $("#trade-unit").textContent = mode === "buy" ? "GNOT" : "shares";
  $("#trade-amount").value = mode === "buy" ? "1" : held ? String(side === YES ? held.yes : held.no) : "";
  renderPresets();
  requestQuote();
}

function renderPresets() {
  const presets = $("#trade-presets");
  presets.replaceChildren();
  const values = mode === "buy" ? [["0.5", "0.5"], ["1", "1"], ["5", "5"], ["10", "10"]] :
    held ? [["25%", 0.25], ["50%", 0.5], ["Max", 1]] : [];
  for (const [label, value] of values) {
    const preset = node("button", mode === "buy" ? `${label} GNOT` : label);
    preset.type = "button";
    preset.addEventListener("click", () => {
      const owned = side === YES ? held.yes : held.no;
      $("#trade-amount").value = mode === "buy" ? value : String(Math.floor(owned * value));
      requestQuote();
    });
    presets.append(preset);
  }
}

function amount() {
  const raw = $("#trade-amount").value.trim().replace(",", ".");
  if (!/^\d*\.?\d+$/.test(raw)) return 0;
  return mode === "buy" ? toUgnot(raw) : Math.floor(Number(raw));
}

function quoteRows(rows, status = "", tone = "") {
  const quote = $("#trade-quote");
  quote.replaceChildren();
  for (const [label, value, main] of rows) {
    quote.append(node("dt", label), node("dd", value, main ? "quote-main" : ""));
  }
  if (status) {
    const line = node("dd", status, "quote-status");
    if (tone) line.dataset.tone = tone;
    quote.append(line);
  }
}

function requestQuote() {
  clearTimeout(quoteTimer);
  lastQuote = null;
  updateSubmit();
  if (!terms || !tradeOpen()) return;
  const value = amount();
  if (!value) {
    quoteRows([], mode === "buy" ? "Enter an amount in GNOT." : "Enter a number of shares.");
    return;
  }
  if (mode === "sell" && held && value > (side === YES ? held.yes : held.no)) {
    quoteRows([], `You hold ${shares(side === YES ? held.yes : held.no)} ${side === YES ? "YES" : "NO"} shares.`, "error");
    return;
  }
  quoteRows([], "Quoting from the realm…");
  const seq = ++quoteSeq;
  quoteTimer = setTimeout(async () => {
    try {
      const quote = mode === "buy" ? await quoteBuy(terms, side, value) : await quoteSell(terms, side, value);
      if (seq !== quoteSeq) return;
      lastQuote = { mode, side, value, ...quote };
      const label = side === YES ? "YES" : "NO";
      if (mode === "buy") {
        quoteRows([
          [`${label} shares`, shares(quote.fill), true],
          ["Average price", `${((quote.cost / quote.fill) * 100).toFixed(1)}%`],
          ["Fee", gnot(quote.fee, 6)],
          ["Refund", gnot(quote.refund, 6)],
          ["Pays if right", gnot(quote.fill, 6)],
          ["YES price after", pct(quote.priceBps)],
        ]);
      } else {
        quoteRows([
          ["You receive", gnot(quote.net, 6), true],
          ["Fee", gnot(quote.fee, 6)],
          ["YES price after", pct(quote.priceBps)],
        ]);
      }
    } catch (error) {
      if (seq !== quoteSeq) return;
      const message = /liquidity below minimum|market closed/.test(error.message) ? "Trading has stopped for this market." : "This trade can’t be quoted. Try a smaller amount.";
      quoteRows([], message, "error");
    }
    updateSubmit();
  }, 280);
}

function updateSubmit() {
  const submit = $("#trade-submit");
  if (!wallet.address) {
    submit.textContent = "Connect wallet";
    submit.disabled = false;
    return;
  }
  const label = side === YES ? "YES" : "NO";
  submit.textContent = mode === "buy" ? `Buy ${label}` : `Sell ${label}`;
  submit.disabled = !lastQuote;
}

async function submitTrade(event) {
  if (!wallet.address) {
    const { connect } = await import("../lib/wallet.js");
    try { await connect(); } catch { /* The wallet module shows the reason. */ }
    return;
  }
  if (!lastQuote) return;
  const slip = Number($("#trade-slippage").value);
  const label = side === YES ? "YES" : "NO";
  if (lastQuote.mode === "buy") {
    const minShares = Math.max(1, Math.floor(lastQuote.fill * (1 - slip)));
    await act(marketCall("Buy", [side, minShares], `Buy ${label}`, lastQuote.value), event.currentTarget);
  } else {
    const minOut = Math.max(1, Math.floor(lastQuote.net * (1 - slip)));
    await act(marketCall("Sell", [side, lastQuote.value, minOut], `Sell ${label}`), event.currentTarget);
  }
}

function renderTrade() {
  const open = tradeOpen();
  $("#trade-open").hidden = !open;
  $("#trade-closed").hidden = open;
  if (!open) {
    $("#trade-closed-text").textContent = record.res ? `This market settled ${outcomes[record.res]}. Winning shares redeem for 1 ugnot each.` :
      "Trading has closed. The settlement panel shows what happens next.";
  }
}

/* Position */

function renderPosition() {
  const body = $("#position-body");
  body.replaceChildren();
  if (!wallet.address) {
    body.append(node("p", "Connect a wallet to see your shares.", "panel-note"));
    return;
  }
  if (!held) {
    body.append(node("p", "Loading your position…", "loading-line"));
    return;
  }
  const pair = node("div", undefined, "stat-pair");
  for (const [label, value] of [["YES shares", held.yes], ["NO shares", held.no]]) {
    const cell = node("div");
    cell.append(node("span", label), node("strong", shares(value)));
    pair.append(cell);
  }
  body.append(pair);
  const list = node("div", undefined, "action-list");
  const total = held.yes + held.no;
  if (!record.res && total) {
    const value = Math.floor(held.yes * (record.priceBps / 10_000) + held.no * (1 - record.priceBps / 10_000));
    body.append(node("p", `Marked at the current price: ${gnot(value, 4)}.`, "panel-note"));
    const pairs = Math.min(held.yes, held.no);
    if (pairs > 0 && now() < terms.closes) {
      list.append(row("Merge pairs", `Return ${shares(pairs)} YES + NO pairs for ${gnot(pairs, 6)}, with no fee.`,
        button("Merge", "btn-ghost btn-sm", (event) => act(marketCall("Merge", [pairs], "Merge"), event.currentTarget))));
    }
  }
  if (record.res && total) {
    const payout = record.res === 1 ? held.yes : record.res === 2 ? held.no : Math.floor(total / 2);
    list.append(row("Redeem", `Your shares pay ${gnot(payout, 6)}.`,
      button("Redeem", "btn-blue btn-sm", (event) => act(marketCall("Redeem", [], "Redeem"), event.currentTarget), payout === 0)));
  }
  if (!total) body.append(node("p", tradeOpen() ? "You hold no shares yet. Use the trade panel to buy." : "You hold no shares in this market.", "panel-note"));
  if (wallet.address === terms.creator) {
    list.append(row("Creator fees", terms.fees ? `${gnot(terms.fees, 6)} in trading fees is ready to withdraw.` : "No trading fees to withdraw yet.",
      button("Withdraw fees", "btn-ghost btn-sm", (event) => act(marketCall("WithdrawLP", [], "Withdraw fees"), event.currentTarget), !terms.fees)));
  }
  if (list.childElementCount) body.append(list);
}

/* Loading */

async function loadPosition() {
  held = null;
  renderPosition();
  if (!wallet.address || !record) return;
  try {
    held = await position(id, wallet.address);
  } catch {
    held = { yes: 0, no: 0 };
  }
  renderPosition();
  renderPresets();
}

async function loadExtras() {
  if (terms.kind === 1 && !record.res) {
    try {
      progress = terms.fact.kind === 4 ? (await queryJSON(`${deployment.realm}.MarketJSON(${terms.fact.target})`))?.res ?? 0 : await factProgress(terms.fact);
    } catch { progress = null; }
  }
  if (record.caseId && deployment.courtRealm) {
    try { caseRecord = await queryJSON(`${deployment.courtRealm}.CaseJSON(${record.caseId})`); } catch { caseRecord = null; }
  }
  renderSettlement();
}

async function load() {
  if (!Number.isSafeInteger(id) || id < 1) {
    showError("The link is missing a market number.");
    return;
  }
  try {
    const [nextRecord, nextTerms] = await Promise.all([
      queryJSON(`${deployment.realm}.MarketJSON(${id})`),
      marketTerms(id),
    ]);
    if (!nextRecord || nextRecord.id !== id) throw new Error("missing");
    const first = !record;
    record = nextRecord;
    terms = nextTerms;
    $("#market-error").hidden = true;
    $("#market-body").hidden = false;
    renderHead();
    renderPrice();
    renderTerms();
    renderSettlement();
    renderTrade();
    if (first) setMode("buy");
    else requestQuote();
    loadPosition();
    loadExtras();
  } catch (error) {
    if (!record) showError(/not found|missing/.test(error.message) ? `Market #${id} doesn’t exist on ${deployment.network}.` : `Couldn’t reach ${deployment.network}. Try again in a moment.`);
  }
}

function showError(text) {
  $("#market-question").textContent = "Market unavailable";
  $("#market-error-text").textContent = text;
  $("#market-error").hidden = false;
  $("#market-body").hidden = true;
}

for (const tab of document.querySelectorAll("[data-mode]")) tab.addEventListener("click", () => setMode(tab.dataset.mode));
for (const choice of document.querySelectorAll("[data-side]")) {
  choice.addEventListener("click", () => {
    side = Number(choice.dataset.side) === NO ? NO : YES;
    for (const other of document.querySelectorAll("[data-side]")) other.setAttribute("aria-pressed", String(other === choice));
    if (mode === "sell" && held) $("#trade-amount").value = String(side === YES ? held.yes : held.no);
    requestQuote();
  });
}
for (const choice of document.querySelectorAll("[data-side]")) choice.setAttribute("aria-pressed", String(Number(choice.dataset.side) === side));
$("#trade-amount").addEventListener("input", requestQuote);
$("#trade-submit").addEventListener("click", submitTrade);
$("#market-retry").addEventListener("click", load);

let lastAddress = null;
onWallet(() => {
  updateSubmit();
  if (wallet.address === lastAddress) return;
  lastAddress = wallet.address;
  if (record) loadPosition();
  if (record && terms?.kind === 2) renderSettlement();
});

startSite();
load();
setInterval(() => document.visibilityState === "visible" && load(), 20000);
