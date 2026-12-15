import { balanceOf, cleanLog, gnot, parseValues } from "./chain.js";
import { deployment, txUrl } from "./realms.js";

const REMEMBER_KEY = "evenhand-wallet";
const GAS_FEE = 200_000;
const GAS_WANTED = 60_000_000;

export const wallet = { address: "", balance: null };
const listeners = new Set();
let subscribed = false;

export class WalletError extends Error {}

const adena = () => window.adena;
const short = (address) => `${address.slice(0, 7)}…${address.slice(-4)}`;

export function onWallet(listener) {
  listeners.add(listener);
  listener(wallet);
  return () => listeners.delete(listener);
}

function emit() {
  renderButton();
  for (const listener of listeners) listener(wallet);
}

function remember(on) {
  try {
    if (on) localStorage.setItem(REMEMBER_KEY, "1");
    else localStorage.removeItem(REMEMBER_KEY);
  } catch { /* Storage can be unavailable in private modes. */ }
}

function remembered() {
  try { return localStorage.getItem(REMEMBER_KEY) === "1"; } catch { return false; }
}

async function waitForAdena(ms = 1500) {
  const end = Date.now() + ms;
  while (!adena() && Date.now() < end) await new Promise((resolve) => setTimeout(resolve, 100));
  return adena();
}

function failure(response, fallback) {
  const log = response?.data?.deliverTx?.ResponseBase?.Log ?? response?.data?.checkTx?.ResponseBase?.Log ??
    response?.data?.log ?? "";
  return cleanLog(log) || cleanLog(response?.message) || fallback;
}

async function account() {
  const response = await adena().GetAccount();
  return response?.status === "success" ? response.data : null;
}

async function ensureNetwork() {
  let current = await account();
  if (!current) throw new WalletError("Unlock Adena and try again.");
  if (current.chainId === deployment.chainId) return current;
  let switched = await adena().SwitchNetwork(deployment.chainId);
  if (switched?.status !== "success") {
    await adena().AddNetwork({ chainId: deployment.chainId, chainName: deployment.chainName, rpcUrl: deployment.rpc });
    switched = await adena().SwitchNetwork(deployment.chainId);
  }
  current = await account();
  if (current?.chainId !== deployment.chainId) throw new WalletError(`Switch Adena to ${deployment.chainName}.`);
  return current;
}

function subscribe() {
  if (subscribed || !adena()?.On) return;
  subscribed = true;
  adena().On("changedAccount", () => sync());
  adena().On("changedNetwork", () => sync());
}

async function sync() {
  const current = await account().catch(() => null);
  wallet.address = current && current.chainId === deployment.chainId ? current.address : "";
  wallet.balance = null;
  emit();
  if (wallet.address) refreshBalance();
}

export async function refreshBalance() {
  if (!wallet.address) return;
  try {
    wallet.balance = await balanceOf(wallet.address);
    emit();
  } catch { /* The balance stays unknown when the RPC is unreachable. */ }
}

export async function connect() {
  if (!(await waitForAdena(300))) {
    openFallback();
    throw new WalletError("Install Adena to sign in the browser.");
  }
  const established = await adena().AddEstablish("Evenhand");
  if (established?.status !== "success" && established?.type !== "ALREADY_CONNECTED") {
    throw new WalletError(established?.message || "Adena did not connect.");
  }
  const current = await ensureNetwork();
  subscribe();
  wallet.address = current.address;
  remember(true);
  emit();
  await refreshBalance();
  return wallet.address;
}

export function disconnect() {
  remember(false);
  wallet.address = "";
  wallet.balance = null;
  emit();
}

function decodeHash(hash) {
  if (!hash) return "";
  if (/^[0-9a-f]{64}$/i.test(hash)) return hash.toLowerCase();
  try {
    return Array.from(atob(hash), (character) => character.charCodeAt(0).toString(16).padStart(2, "0")).join("");
  } catch { return ""; }
}

function decodeResult(response) {
  const data = response?.data?.deliverTx?.ResponseBase?.Data;
  if (!data) return [];
  try {
    return parseValues(new TextDecoder().decode(Uint8Array.from(atob(data), (character) => character.charCodeAt(0))));
  } catch { return []; }
}

/**
 * Signs one realm call in Adena. Without Adena it opens the gnokey fallback,
 * so every action stays possible from a terminal.
 */
export async function call({ pkg, func, args = [], send = 0, label = func }) {
  const message = { pkg, func, args: args.map(String), send };
  if (!(await waitForAdena(300))) {
    openFallback(message, label);
    throw new WalletError("cancelled");
  }
  if (!wallet.address) await connect();
  const current = await ensureNetwork();
  if (current.address !== wallet.address) await sync();
  const toast = showToast(`${label}: confirm in Adena`, "pending");
  try {
    const response = await adena().DoContract({
      messages: [{
        type: "/vm.m_call",
        value: { caller: wallet.address, send: send ? `${send}ugnot` : "", pkg_path: pkg, func, args: message.args },
      }],
      gasFee: GAS_FEE,
      gasWanted: GAS_WANTED,
      memo: "evenhand",
    });
    if (response?.status !== "success") throw new WalletError(failure(response, "The transaction was not sent."));
    const hash = decodeHash(response.data?.hash);
    toast.update(`${label}: confirmed`, "ok", hash);
    refreshBalance();
    return { hash, result: decodeResult(response) };
  } catch (error) {
    toast.update(`${label}: ${error.message || "failed"}`, "error");
    throw error;
  }
}

/* Interface */

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

let toastRegion;
export function showToast(text, tone = "info", hash = "") {
  if (!toastRegion) {
    toastRegion = element("div", "toasts");
    toastRegion.setAttribute("role", "status");
    toastRegion.setAttribute("aria-live", "polite");
    document.body.append(toastRegion);
  }
  const toast = element("div", "toast");
  const label = element("p");
  const close = element("button", "toast-close", "×");
  close.type = "button";
  close.setAttribute("aria-label", "Dismiss");
  close.addEventListener("click", () => toast.remove());
  toast.append(label, close);
  toastRegion.append(toast);
  let timer;
  const update = (message, nextTone = tone, txHash = "") => {
    toast.dataset.tone = nextTone;
    label.replaceChildren(message);
    if (txHash) {
      const link = element("a", "", "View transaction ↗");
      link.href = txUrl(txHash);
      link.target = "_blank";
      link.rel = "noopener";
      label.append(" ", link);
    }
    clearTimeout(timer);
    if (nextTone !== "pending") timer = setTimeout(() => toast.remove(), nextTone === "error" ? 12000 : 9000);
  };
  update(text, tone, hash);
  return { update, remove: () => toast.remove() };
}

function gnokeyCommand({ pkg, func, args, send }) {
  const parts = ["gnokey maketx call", `-pkgpath "${pkg}"`, `-func "${func}"`];
  for (const arg of args) parts.push(`-args ${JSON.stringify(arg)}`);
  if (send) parts.push(`-send "${send}ugnot"`);
  parts.push(`-gas-fee 1000000ugnot -gas-wanted 100000000`, `-broadcast -chainid ${deployment.chainId}`,
    `-remote ${deployment.rpc}`, "YOUR_KEY");
  return parts.join(" \\\n  ");
}

let dialog;
function openFallback(message, label) {
  if (!dialog) {
    dialog = element("dialog", "wallet-dialog");
    dialog.setAttribute("aria-labelledby", "wallet-dialog-title");
    dialog.innerHTML = `
      <form method="dialog" class="wallet-dialog-close"><button aria-label="Close">×</button></form>
      <h2 id="wallet-dialog-title">Sign with a Gno wallet</h2>
      <p>Evenhand signs transactions with <a href="https://adena.app" target="_blank" rel="noopener">Adena</a>, the Gno.land browser wallet. Install it, create an account, then come back and connect.</p>
      <div class="wallet-dialog-actions"><a class="btn btn-blue" href="https://adena.app" target="_blank" rel="noopener">Install Adena ↗</a></div>
      <div class="wallet-dialog-cli" hidden>
        <p>Or sign this exact call with <code>gnokey</code>:</p>
        <pre><code></code></pre>
        <button type="button" class="btn btn-ghost wallet-copy">Copy command</button>
      </div>`;
    document.body.append(dialog);
    dialog.querySelector(".wallet-copy").addEventListener("click", async (event) => {
      await navigator.clipboard?.writeText(dialog.querySelector("pre code").textContent);
      event.currentTarget.textContent = "Copied";
    });
    dialog.addEventListener("click", (event) => event.target === dialog && dialog.close());
  }
  const cli = dialog.querySelector(".wallet-dialog-cli");
  cli.hidden = !message;
  if (message) {
    dialog.querySelector("pre code").textContent = gnokeyCommand(message);
    dialog.querySelector(".wallet-copy").textContent = "Copy command";
    dialog.querySelector("h2").textContent = label ? `${label}: sign with a Gno wallet` : "Sign with a Gno wallet";
  }
  dialog.showModal();
}

let button;
let menu;
function renderButton() {
  if (!button) return;
  if (!wallet.address) {
    button.textContent = "Connect wallet";
    button.removeAttribute("aria-expanded");
    button.dataset.connected = "false";
    if (menu) menu.hidden = true;
    return;
  }
  button.dataset.connected = "true";
  button.setAttribute("aria-expanded", String(menu ? !menu.hidden : false));
  button.replaceChildren(element("i", "wallet-dot"), element("span", "", short(wallet.address)));
  if (wallet.balance !== null) button.append(element("small", "", gnot(wallet.balance, 1)));
  if (menu) {
    menu.querySelector("[data-wallet-address]").textContent = wallet.address;
    menu.querySelector("[data-wallet-balance]").textContent = wallet.balance === null ? "Balance unavailable" : gnot(wallet.balance, 4);
  }
}

function buildMenu() {
  menu = element("div", "wallet-menu");
  menu.id = "wallet-menu";
  menu.hidden = true;
  const faucet = deployment.faucet ? `<a href="${deployment.faucet}" target="_blank" rel="noopener">Get testnet GNOT ↗</a>` : "";
  menu.innerHTML = `
    <p class="wallet-menu-label">${deployment.network}</p>
    <p class="wallet-menu-address" data-wallet-address></p>
    <p class="wallet-menu-balance" data-wallet-balance></p>
    <button type="button" data-wallet-copy>Copy address</button>
    <a href="/portfolio">Your positions</a>
    <a href="/jury">Juror desk</a>
    ${faucet}
    <button type="button" data-wallet-disconnect>Disconnect</button>`;
  menu.querySelector("[data-wallet-copy]").addEventListener("click", async (event) => {
    await navigator.clipboard?.writeText(wallet.address);
    event.currentTarget.textContent = "Copied";
    setTimeout(() => { event.target.textContent = "Copy address"; }, 1500);
  });
  menu.querySelector("[data-wallet-disconnect]").addEventListener("click", () => disconnect());
  return menu;
}

export function connectWallet() {
  button = document.querySelector("#wallet-button");
  if (button) {
    button.setAttribute("aria-controls", "wallet-menu");
    button.closest(".nav")?.append(buildMenu());
    button.addEventListener("click", async (event) => {
      event.stopPropagation();
      if (wallet.address) {
        menu.hidden = !menu.hidden;
        renderButton();
        return;
      }
      try { await connect(); } catch (error) {
        if (error.message !== "Install Adena to sign in the browser.") showToast(error.message, "error");
      }
    });
    document.addEventListener("click", (event) => {
      if (menu && !menu.hidden && !menu.contains(event.target)) {
        menu.hidden = true;
        renderButton();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu && !menu.hidden) {
        menu.hidden = true;
        renderButton();
        button.focus();
      }
    });
  }
  renderButton();
  if (remembered()) {
    waitForAdena().then(async (present) => {
      if (!present) return;
      subscribe();
      await sync();
    });
  }
}
