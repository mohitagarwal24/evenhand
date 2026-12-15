import { deployment } from "./realms.js";

export const UGNOT = 1_000_000;
export const FEE_BPS = 100;
export const MIN_FUNDING = 1_000_000;
export const OBSERVER_REWARD = 100_000;
export const JUROR_STAKE = 1_000_000;
export const MAX_AMOUNT = 1_000_000_000_000;
export const YES = 0;
export const NO = 1;
export const outcomes = [null, "YES", "NO", "INVALID"];

const toHex = (bytes) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

export class QueryError extends Error {}

/** Runs one ABCI query and returns the decoded response data. */
export async function abciQuery(path, data = "") {
  const url = new URL("/abci_query", deployment.rpc);
  url.search = new URLSearchParams({ path: `"${path}"`, data: `0x${toHex(new TextEncoder().encode(data))}` });
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new QueryError("The RPC node is offline.");
  const payload = (await response.json()).result?.response?.ResponseBase;
  if (payload?.Error) throw new QueryError(cleanLog(payload.Log) || "The query failed.");
  if (!payload?.Data) throw new QueryError("The query returned no data.");
  return new TextDecoder().decode(Uint8Array.from(atob(payload.Data), (character) => character.charCodeAt(0)));
}

export function cleanLog(log = "") {
  const panic = log.match(/panic: ([^\n]+)/)?.[1] ?? log.match(/Data: [^\n]*s:"([^"]+)"/)?.[1];
  return (panic ?? log.split("\n")[0] ?? "").trim().slice(0, 240);
}

/** Parses qeval output lines such as `(7 int64)` and `("text" string)`. */
export function parseValues(raw) {
  return raw.split("\n").filter(Boolean).map((line) => {
    if (!line.startsWith("(") || !line.endsWith(")")) throw new QueryError("Unexpected query output.");
    const body = line.slice(1, -1);
    const space = body.lastIndexOf(" ");
    const type = body.slice(space + 1);
    const value = body.slice(0, Math.max(space, 0));
    if (type === "string") {
      if (value === "") return "";
      try { return JSON.parse(value); } catch { return value.slice(1, -1); }
    }
    if (type === "bool") return value === "true";
    if (/^u?int|^float/.test(type)) return Number(value);
    return value;
  });
}

export async function qeval(pkg, expression) {
  return parseValues(await abciQuery("vm/qeval", `${pkg}.${expression}`));
}

export async function queryJSON(expression) {
  const decoded = await abciQuery("vm/qeval", expression);
  if (!decoded.startsWith("(") || !decoded.endsWith(" string)")) throw new QueryError("Unexpected query type.");
  const json = JSON.parse(decoded.slice(1, -8));
  if (typeof json !== "string") throw new QueryError("Unexpected query value.");
  return JSON.parse(json);
}

export async function balanceOf(address) {
  const raw = JSON.parse(await abciQuery(`bank/balances/${address}`));
  return Number(raw.match(/(\d+)ugnot/)?.[1] ?? 0);
}

export const isAddress = (value) => /^g1[02-9ac-hj-np-z]{38}$/.test(value);
const quoteGo = (value) => JSON.stringify(value);
const goFloat = (value) => (Number.isInteger(value) ? `${value}.0` : String(value));

/** Reads the settlement terms and pool state that `MarketJSON` leaves out. */
export async function marketTerms(id) {
  const [kind, creator, opens, closes, factKind, factTarget, threshold, propose, challenge, commit, reveal, quorum, bond,
    proposed, proposer, disputer, result, reason, challengeEnd, observerReward, x, y, l, initial, fees, sets, holders] =
    await qeval(deployment.realm, `func() (int, string, int64, int64, int, string, int64, int64, int64, int64, int64, int, int64, int, string, string, int, string, int64, int64, int64, int64, float64, float64, int64, int64, int64) { m := get(${id}); return m.kind, string(m.creator), m.opens, m.closes, m.fact.kind, m.fact.target, m.fact.threshold, m.jury.propose, m.jury.challenge, m.jury.commit, m.jury.reveal, m.jury.quorum, m.jury.bond, m.proposed, string(m.proposer), string(m.disputer), m.result, m.reason, m.challengeEnd, m.observerReward, m.pool.X, m.pool.Y, m.pool.L, m.initialLiquidity, m.fees, m.ledger.Sets(), int64(m.ledger.HoldersCount()) }()`);
  return {
    kind, creator, opens, closes, fact: { kind: factKind, target: factTarget, threshold },
    jury: { propose, challenge, commit, reveal, quorum, bond },
    proposed, proposer, disputer, result, reason, challengeEnd, observerReward,
    pool: { x, y, l }, initial, fees, sets, holders,
    hardDeadline: closes + propose + challenge + commit + reveal + 86400,
  };
}

export async function position(id, address) {
  const [yes, no] = await qeval(deployment.realm, `Position(${id}, address(${quoteGo(address)}))`);
  return { yes, no };
}

export async function factProgress(fact) {
  if (fact.kind === 1) return (await qeval(deployment.users, "GetReadonlyAddrStore().Size()"))[0];
  if (fact.kind === 2) {
    const status = await (await fetch(new URL("/status", deployment.rpc), { signal: AbortSignal.timeout(8000) })).json();
    return Number(status.result.sync_info.latest_block_height);
  }
  if (fact.kind === 3) return balanceOf(fact.target);
  return null;
}

export const ceilFee = (amount) => Math.floor((amount * FEE_BPS + 9999) / 10_000);
const nowSoon = () => Math.floor(Date.now() / 1000) + 6;

function poolExpression(terms) {
  const { x, y, l } = terms.pool;
  return `p := Pool{X: ${x}, Y: ${y}, L: ${goFloat(l)}}; l := LiquidityAt(${goFloat(terms.initial)}, ${terms.opens}, ${nowSoon()}, ${terms.closes}); if l < 100 { l = 100 }; if l < p.L { p, _, _ = Rescale(p, l) }`;
}

/** Quotes a buy exactly as `Buy` will fill it, a few seconds from now. */
export async function quoteBuy(terms, side, budget) {
  let tradeBudget = Math.floor((budget * 10_000) / (10_000 + FEE_BPS));
  tradeBudget = Math.min(tradeBudget, MAX_AMOUNT - terms.sets);
  if (tradeBudget <= 0) throw new QueryError("Amount too small.");
  const [fill, cost, priceBps] = await qeval(deployment.pmamm,
    `func() (int64, int64, int64) { ${poolExpression(terms)}; f, c, n := BuyWithBudget(p, ${side}, ${tradeBudget}); return f, c, PriceYesBps(n.X, n.Y, n.L) }()`);
  const fee = ceilFee(cost);
  return { fill, cost, fee, refund: budget - cost - fee, priceBps };
}

export async function quoteSell(terms, side, amount) {
  const [out, priceBps] = await qeval(deployment.pmamm,
    `func() (int64, int64) { ${poolExpression(terms)}; o, n := QuoteSell(p, ${side}, ${amount}); return o, PriceYesBps(n.X, n.Y, n.L) }()`);
  const fee = ceilFee(out);
  return { out, fee, net: out - fee, priceBps };
}

export async function usernameOf(address) {
  const [name] = await qeval(deployment.users,
    `func() string { u := ResolveAddress(address(${quoteGo(address)})); if u == nil { return "" }; return u.Name() }()`);
  return name;
}

export async function nameTaken(name) {
  const [, taken] = await qeval(deployment.users, `IsCanonicalTaken(${quoteGo(name)})`);
  return taken;
}

export const nymPattern = /^nym-(?!gno|gi|gl)[a-z]{5,13}\d{3}$/;

export async function commitDomain(caseId) {
  return (await qeval(deployment.courtRealm, `CommitDomain(${caseId})`))[0];
}

export async function eligibility(caseId, address) {
  const [ok, reason] = await qeval(deployment.courtRealm, `Eligible(${caseId}, address(${quoteGo(address)}))`);
  return { ok, reason };
}

/** Matches `jury.CommitHash`: SHA-256 over length-prefixed fields. */
export async function commitHash(domain, juror, vote, reason, salt) {
  const encoder = new TextEncoder();
  const input = [domain, juror, String(vote), reason, salt]
    .map((field) => `${encoder.encode(field).length}:${field}`).join("");
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(input))));
}

export function newSalt() {
  return toHex(crypto.getRandomValues(new Uint8Array(16)));
}

export const gnot = (ugnot, digits = 2) => `${(ugnot / UGNOT).toLocaleString(undefined, { maximumFractionDigits: digits })} GNOT`;
export const toUgnot = (value) => Math.round(Number(value) * UGNOT);
export const shareCount = (value) => value.toLocaleString();
