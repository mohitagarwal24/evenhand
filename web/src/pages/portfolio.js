import { gnot, outcomes, position, queryJSON } from "../lib/chain.js";
import { deployment } from "../lib/realms.js";
import { startSite } from "../lib/site.js";
import { call, connect, onWallet, wallet } from "../lib/wallet.js";

const list = document.querySelector("#portfolio-list");
let seq = 0;

function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined && text !== null) item.textContent = text;
  if (className) item.className = className;
  return item;
}

function empty(title, text, action) {
  const box = node("div", undefined, "empty-state");
  box.append(node("h2", title), node("p", text));
  if (action) box.append(action);
  list.replaceChildren(box);
}

async function allMarkets() {
  const markets = [];
  for (let offset = 0; offset < 200; offset += 20) {
    const page = await queryJSON(`${deployment.realm}.MarketsJSON(${offset},20)`);
    if (!Array.isArray(page) || !page.length) break;
    markets.push(...page);
    if (page.length < 20) break;
  }
  return markets;
}

function payout(market, held) {
  if (market.res === 1) return held.yes;
  if (market.res === 2) return held.no;
  if (market.res === 3) return Math.floor((held.yes + held.no) / 2);
  return Math.floor(held.yes * (market.priceBps / 10_000) + held.no * (1 - market.priceBps / 10_000));
}

function row(market, held) {
  const item = node("article", undefined, "item");
  const main = node("div");
  const title = node("a", market.question.replace(/^\[DEMO\] /, ""));
  title.href = `/market?id=${market.id}`;
  const heading = node("h3");
  heading.append(title);
  main.append(heading, node("p", `Market #${market.id} · ${market.phase} · ${held.yes.toLocaleString()} YES · ${held.no.toLocaleString()} NO`));
  const side = node("div", undefined, "item-side");
  const value = payout(market, held);
  side.append(node("strong", gnot(value, 6)), node("span", market.res ? `Settled ${outcomes[market.res]}` : `Marked at ${(market.priceBps / 100).toFixed(1)}% YES`));
  if (market.res && value > 0) {
    const redeem = node("button", "Redeem", "btn btn-blue btn-sm");
    redeem.type = "button";
    redeem.addEventListener("click", async () => {
      redeem.disabled = true;
      try {
        await call({ pkg: deployment.realm, func: "Redeem", args: [market.id], label: "Redeem" });
        setTimeout(load, 1200);
      } catch {
        redeem.disabled = false;
      }
    });
    side.append(redeem);
  }
  item.append(main, side);
  return item;
}

async function load() {
  const current = ++seq;
  if (!wallet.address) {
    const action = node("button", "Connect wallet", "btn btn-blue");
    action.type = "button";
    action.addEventListener("click", async () => { try { await connect(); } catch { /* shown */ } });
    empty("Connect a wallet to see your positions.", "Your shares are read straight from the realm.", action);
    return;
  }
  list.replaceChildren(node("p", "Reading your positions…", "loading-line"));
  try {
    const markets = await allMarkets();
    const holdings = await Promise.all(markets.map((market) => position(market.id, wallet.address).catch(() => ({ yes: 0, no: 0 }))));
    if (current !== seq) return;
    const rows = markets.map((market, index) => [market, holdings[index]]).filter(([, held]) => held.yes + held.no > 0);
    if (!rows.length) {
      const action = node("a", "Browse markets", "btn btn-blue");
      action.href = "/markets#board";
      empty("No positions yet.", "Shares you buy show up here, along with redemption once a market settles.", action);
      return;
    }
    rows.sort(([a], [b]) => Number(Boolean(b.res)) - Number(Boolean(a.res)) || b.id - a.id);
    list.replaceChildren(...rows.map(([market, held]) => row(market, held)));
  } catch {
    const action = node("button", "Try again", "btn btn-blue");
    action.type = "button";
    action.addEventListener("click", load);
    empty("Positions couldn’t be loaded.", `${deployment.network} didn’t respond.`, action);
  }
}

let lastAddress = null;
onWallet(() => {
  if (wallet.address === lastAddress) return;
  lastAddress = wallet.address;
  load();
});
startSite();
