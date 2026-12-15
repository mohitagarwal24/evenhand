import { JUROR_STAKE, commitDomain, commitHash, eligibility, gnot, nameTaken, newSalt, nymPattern, outcomes, queryJSON,
  usernameOf } from "../lib/chain.js";
import { deployment } from "../lib/realms.js";
import { startSite } from "../lib/site.js";
import { call, connect, onWallet, refreshBalance, showToast, wallet } from "../lib/wallet.js";

const $ = (selector) => document.querySelector(selector);
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const when = (seconds) => dateFormat.format(new Date(seconds * 1000));
const now = () => Math.floor(Date.now() / 1000);
const COOLDOWN = 600;

let cases = [];
let marketsByCase = new Map();
let juror = undefined;
let username = undefined;
let busy = false;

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

async function act(options, trigger, after) {
  if (busy) return null;
  busy = true;
  if (trigger) trigger.disabled = true;
  try {
    const result = await call(options);
    after?.();
    setTimeout(refresh, 1200);
    return result;
  } catch {
    return null;
  } finally {
    busy = false;
    if (trigger) trigger.disabled = false;
  }
}

/* Ballots are saved before the commit is sent, because the salt can't be recovered. */

const ballotKey = (caseId) => `evenhand-ballot:${deployment.chainId}:${deployment.courtRealm}:${wallet.address}:${caseId}`;
function loadBallot(caseId) {
  try { return JSON.parse(localStorage.getItem(ballotKey(caseId)) ?? "null"); } catch { return null; }
}
function saveBallot(caseId, ballot) {
  try { localStorage.setItem(ballotKey(caseId), JSON.stringify(ballot)); } catch { /* The download is the backup. */ }
}
function downloadBallot(caseId, ballot) {
  const blob = new Blob([JSON.stringify({ court: deployment.courtRealm, chainId: deployment.chainId, case: caseId, juror: wallet.address, ...ballot }, null, 2)], { type: "application/json" });
  const link = node("a");
  link.href = URL.createObjectURL(blob);
  link.download = `evenhand-ballot-case-${caseId}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

/* Join steps */

function step(title, text, done, current) {
  const item = node("li", undefined, "step");
  item.dataset.done = String(done);
  item.dataset.current = String(current);
  const body = node("div");
  body.append(node("h3", title));
  if (text) body.append(node("p", text));
  item.append(body);
  return { item, body };
}

function usernameForm(body) {
  const form = node("form", undefined, "inline-form");
  form.innerHTML = `<label class="sr-only" for="nym">Username</label><input class="input mono" id="nym" value="nym-" autocomplete="off" spellcheck="false" maxlength="20"><button class="btn btn-blue btn-sm" type="submit">Claim</button>`;
  const status = node("p", "Format: nym- then 5 to 13 lowercase letters, then 3 digits. Example: nym-juniper042.", "hint");
  body.append(form, status);
  const input = form.querySelector("input");
  let checkTimer;
  input.addEventListener("input", () => {
    clearTimeout(checkTimer);
    const name = input.value.trim();
    if (!nymPattern.test(name)) {
      status.textContent = "Format: nym- then 5 to 13 lowercase letters, then 3 digits. It can’t start with gno, gi or gl.";
      return;
    }
    status.textContent = "Checking…";
    checkTimer = setTimeout(async () => {
      try { status.textContent = (await nameTaken(name)) ? "That name, or one that looks like it, is taken." : "Available."; } catch { status.textContent = ""; }
    }, 300);
  });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = input.value.trim();
    if (!nymPattern.test(name)) {
      input.focus();
      return;
    }
    act({ pkg: deployment.namereg, func: "Register", args: [name], label: "Claim username" }, form.querySelector("button"));
  });
}

function renderJoin() {
  const body = $("#join-body");
  body.replaceChildren();
  if (!wallet.address) {
    body.append(node("p", "Connect a wallet to check your juror status.", "panel-note"),
      button("Connect wallet", "btn-blue btn-block", async () => { try { await connect(); } catch { /* shown */ } }));
    return;
  }
  if (juror === undefined || username === undefined) {
    body.append(node("p", "Checking your account…", "loading-line"));
    return;
  }
  const steps = node("ol", undefined, "steps");
  const funded = juror !== null || (wallet.balance ?? 0) >= JUROR_STAKE + 400_000;
  const fund = step("Get testnet GNOT", funded ? `Balance ${wallet.balance === null ? "unknown" : gnot(wallet.balance, 2)}.` : "You need about 1.4 GNOT: the 1 GNOT stake plus network fees.", funded, !funded);
  if (!funded && deployment.faucet) {
    const faucet = node("a", "Open the faucet ↗", "btn btn-ghost btn-sm");
    faucet.href = deployment.faucet;
    faucet.target = "_blank";
    faucet.rel = "noopener";
    fund.body.append(faucet, button("I’ve funded it", "btn-ghost btn-sm", () => refreshBalance().then(renderJoin)));
  }
  steps.append(fund.item);

  const named = Boolean(username);
  const name = step("Claim a username", named ? `Registered as ${username}.` : "The court only seats named accounts. Claiming one is free.", named, funded && !named);
  if (!named) usernameForm(name.body);
  steps.append(name.item);

  const staked = juror !== null;
  const stake = step("Stake 1 GNOT", staked ? `Registered ${when(juror.registered)} · stake ${gnot(juror.stake, 4)}.` : "You can serve on markets that open after you stake.", staked, named && !staked);
  if (!staked) {
    stake.body.append(button("Stake 1 GNOT", "btn-blue btn-sm", (event) => act({ pkg: deployment.courtRealm, func: "Register", send: JUROR_STAKE, label: "Stake" }, event.currentTarget), !named));
  }
  steps.append(stake.item);
  body.append(steps);

  if (staked) {
    const manage = node("div", undefined, "action-list");
    if (!juror.leaving) {
      manage.append(rowWith("Leave the court", juror.pending ? `You have ${juror.pending} case${juror.pending === 1 ? "" : "s"} to finish first.` : `Withdrawal opens ${COOLDOWN / 60} minutes after you leave.`,
        button("Leave", "btn-ghost btn-sm", (event) => act({ pkg: deployment.courtRealm, func: "Unregister", label: "Leave the court" }, event.currentTarget), juror.pending > 0)));
    } else {
      const ready = now() >= juror.leaving + COOLDOWN && !juror.pending;
      manage.append(rowWith("Withdraw your stake", ready ? `Return ${gnot(juror.stake, 4)} to your wallet.` : `Available ${when(juror.leaving + COOLDOWN)}${juror.pending ? " once your cases finish" : ""}.`,
        button("Withdraw", "btn-blue btn-sm", (event) => act({ pkg: deployment.courtRealm, func: "Withdraw", label: "Withdraw stake" }, event.currentTarget), !ready)));
    }
    body.append(manage);
  }
}

function rowWith(title, text, action) {
  const item = node("div", undefined, "action-row");
  const copy = node("p");
  copy.append(node("strong", title), text);
  item.append(copy);
  if (action) item.append(action);
  return item;
}

/* Cases */

function voteForm(record) {
  const form = node("form", undefined, "action-row");
  form.innerHTML = `
    <p><strong>Seal your vote</strong>Your vote and reason stay hidden until the reveal window. This browser keeps the secret salt, and you can download a backup.</p>
    <div class="action-form">
      <div class="field-row"><span class="field-label" id="vote-label-${record.id}">Vote</span>
        <div class="seg" role="group" aria-labelledby="vote-label-${record.id}"><button type="button" data-vote="1" aria-pressed="true">YES</button><button type="button" data-vote="2" aria-pressed="false">NO</button><button type="button" data-vote="3" aria-pressed="false">INVALID</button></div></div>
      <div class="field-row"><label for="reason-${record.id}">Public reason <span class="hint" data-count>0/280</span></label>
        <textarea class="input" id="reason-${record.id}" required placeholder="Which rule decides it, and what evidence you relied on."></textarea></div>
      <button class="btn btn-blue btn-block" type="submit">Seal vote</button>
    </div>`;
  let vote = 1;
  for (const choice of form.querySelectorAll("[data-vote]")) {
    choice.addEventListener("click", () => {
      vote = Number(choice.dataset.vote);
      for (const other of form.querySelectorAll("[data-vote]")) other.setAttribute("aria-pressed", String(other === choice));
    });
  }
  const textarea = form.querySelector("textarea");
  textarea.addEventListener("input", () => { form.querySelector("[data-count]").textContent = `${[...textarea.value].length}/280`; });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const reason = textarea.value.trim();
    if (!reason || [...reason].length > 280) {
      textarea.focus();
      return;
    }
    const submit = form.querySelector("[type=submit]");
    submit.disabled = true;
    try {
      const domain = await commitDomain(record.id);
      const salt = newSalt();
      const hash = await commitHash(domain, wallet.address, vote, reason, salt);
      const ballot = { vote, reason, salt, hash, sealedAt: now() };
      saveBallot(record.id, ballot);
      const result = await call({ pkg: deployment.courtRealm, func: "Commit", args: [record.id, hash], label: "Seal vote" });
      ballot.committed = true;
      ballot.tx = result.hash;
      saveBallot(record.id, ballot);
      downloadBallot(record.id, ballot);
      setTimeout(refresh, 1200);
    } catch {
      submit.disabled = false;
    }
  });
  return form;
}

function restoreForm(record) {
  const form = node("div", undefined, "action-row");
  form.innerHTML = `<p><strong>Restore your ballot</strong>This browser has no saved ballot for this case. Load the backup file you downloaded when you sealed it.</p>
    <label class="btn btn-ghost btn-sm">Load backup<input type="file" accept="application/json,.json" class="sr-only"></label>`;
  form.querySelector("input").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data.case !== record.id || data.juror !== wallet.address || !data.salt) throw new Error("This backup is for a different case or account.");
      saveBallot(record.id, { vote: data.vote, reason: data.reason, salt: data.salt, hash: data.hash, committed: true });
      renderCases();
    } catch (error) {
      showToast(error.message || "That file isn’t a ballot backup.", "error");
    }
  });
  return form;
}

async function caseActions(record, container) {
  const list = node("div", undefined, "action-list");
  container.append(list);
  if (record.phase === "Awaiting finalization") {
    list.append(rowWith("Finalize the case", "The reveal window has closed. Anyone can finalize, which slashes non-revealers and pays the majority.",
      button("Finalize", "btn-blue btn-sm", (event) => act({ pkg: deployment.courtRealm, func: "Finalize", args: [record.id], label: "Finalize case" }, event.currentTarget))));
  }
  if (!wallet.address) return;
  const revealed = record.votes.find((vote) => vote.juror === wallet.address);
  if (revealed) {
    list.append(rowWith("You revealed", `${outcomes[revealed.vote]} · ${revealed.reason}`));
    return;
  }
  const ballot = loadBallot(record.id);
  if (record.phase === "Commit") {
    if (ballot?.committed) {
      list.append(rowWith(`Sealed: ${outcomes[ballot.vote]}`, `Reveal opens ${when(record.commitEnd)} and closes ${when(record.revealEnd)}. Come back to reveal, or you lose 20% of your stake.`,
        button("Download backup", "btn-ghost btn-sm", () => downloadBallot(record.id, ballot))));
      return;
    }
    const { ok, reason } = await eligibility(record.id, wallet.address).catch(() => ({ ok: false, reason: "unavailable" }));
    if (!ok) {
      const reasons = { conflicted: "You held shares or took part in this dispute, so you’re recused.", "not registered": "Stake in the court to serve on future cases.",
        "registered after cutoff": "You registered after this market opened, so you can’t serve on it.", leaving: "You’re leaving the court.", "stake too low": "Your stake is below 1 GNOT.",
        "name unavailable": "Your account needs a username." };
      list.append(rowWith("Not eligible", reasons[reason] ?? "Eligibility couldn’t be checked."));
      return;
    }
    if (ballot && !ballot.committed) {
      list.append(rowWith("Unconfirmed seal", "A vote was prepared here but the commit wasn’t confirmed. If Adena shows it as sent, wait for the next refresh. Otherwise seal again.",
        button("Download backup", "btn-ghost btn-sm", () => downloadBallot(record.id, ballot))));
    }
    list.append(voteForm(record));
    return;
  }
  if (record.phase === "Reveal") {
    if (!ballot) {
      list.append(restoreForm(record));
      return;
    }
    list.append(rowWith(`Reveal ${outcomes[ballot.vote]}`, `Publishes your vote and reason: “${ballot.reason}”. Reveal before ${when(record.revealEnd)}.`,
      button("Reveal vote", "btn-blue btn-sm", (event) => act({ pkg: deployment.courtRealm, func: "Reveal", args: [record.id, ballot.vote, ballot.reason, ballot.salt], label: "Reveal vote" }, event.currentTarget))));
  }
  if (record.phase === "Finalized" && ballot) {
    list.append(rowWith("Your sealed vote", `${outcomes[ballot.vote]} was not revealed in time.`));
  }
}

function caseCard(record) {
  const card = node("article", undefined, "panel");
  card.id = `case-${record.id}`;
  const head = node("div", undefined, "panel-title");
  const title = node("h3", `Case #${record.id}`);
  const phase = node("span", record.phase, `chip ${record.phase === "Commit" || record.phase === "Reveal" ? "chip-blue chip-live" : ""}`);
  head.append(title, phase);
  card.append(head, node("p", record.title, "case-question"));
  const facts = node("dl", undefined, "terms");
  const rows = [
    ["Commit until", when(record.commitEnd)],
    ["Reveal until", when(record.revealEnd)],
    ["Quorum", `${record.quorum} revealed votes`],
    ["Revealed", String(record.votes.length)],
  ];
  if (record.phase === "Finalized") rows.push(["Ruling", `${outcomes[record.ruling] ?? "None"}${record.decisive ? "" : " (inconclusive, bonds refunded)"}`]);
  for (const [label, value] of rows) facts.append(node("dt", label), node("dd", value));
  const marketId = marketsByCase.get(record.id);
  const links = node("dd");
  if (marketId) {
    const market = node("a", `Market #${marketId}`);
    market.href = `/market?id=${marketId}`;
    links.append(market, " · ");
  }
  const onyx = node("a", `Court record ↗`);
  onyx.href = `${deployment.court}:case/${record.id}`;
  links.append(onyx);
  facts.append(node("dt", "Links"), links);
  card.append(facts);
  if (record.votes.length) {
    const votes = node("ul", undefined, "case-votes");
    for (const vote of record.votes) {
      const item = node("li");
      item.append(node("strong", outcomes[vote.vote]), ` · ${vote.reason}`);
      votes.append(item);
    }
    card.append(votes);
  }
  caseActions(record, card);
  return card;
}

function renderCases() {
  const list = $("#case-list");
  list.replaceChildren();
  if (!cases.length) {
    const empty = node("div", undefined, "empty-state");
    empty.append(node("h2", "No court cases yet."), node("p", "A case opens when someone challenges a proposed outcome on a jury market. Stake now so you can serve on markets that open later."));
    list.append(empty);
    return;
  }
  const active = cases.filter((record) => record.phase !== "Finalized");
  const done = cases.filter((record) => record.phase === "Finalized");
  for (const record of [...active, ...done]) list.append(caseCard(record));
}

/* Loading */

async function loadAccount() {
  juror = undefined;
  username = undefined;
  renderJoin();
  if (!wallet.address) return;
  const address = wallet.address;
  const [record, name] = await Promise.all([
    queryJSON(`${deployment.courtRealm}.JurorJSON(address("${address}"))`).catch(() => null),
    usernameOf(address).catch(() => ""),
  ]);
  if (address !== wallet.address) return;
  juror = record;
  username = name;
  renderJoin();
}

async function loadCases() {
  try {
    const [records, markets] = await Promise.all([
      queryJSON(`${deployment.courtRealm}.CasesJSON(0,20)`),
      queryJSON(`${deployment.realm}.MarketsJSON(0,20)`).catch(() => []),
    ]);
    cases = Array.isArray(records) ? records : [];
    marketsByCase = new Map(markets.filter((market) => market.caseId).map((market) => [market.caseId, market.id]));
    $("#cases-status").textContent = `${deployment.network} · ${cases.length} case${cases.length === 1 ? "" : "s"}`;
    renderCases();
    if (location.hash && !loadCases.scrolled) {
      loadCases.scrolled = true;
      document.querySelector(location.hash)?.scrollIntoView({ block: "start" });
    }
  } catch {
    $("#cases-status").textContent = `Couldn’t reach ${deployment.network}.`;
    const list = $("#case-list");
    list.replaceChildren();
    const empty = node("div", undefined, "empty-state");
    empty.append(node("h2", "Cases couldn’t be loaded."), button("Try again", "btn-blue btn-sm", loadCases));
    list.append(empty);
  }
}

function refresh() {
  loadAccount();
  loadCases();
}

$("#join-connect")?.addEventListener("click", async () => { try { await connect(); } catch { /* shown */ } });
let lastAddress = null;
onWallet(() => {
  if (wallet.address !== lastAddress) {
    lastAddress = wallet.address;
    refresh();
  } else {
    renderJoin();
  }
});
startSite();
setInterval(() => document.visibilityState === "visible" && loadCases(), 30000);
