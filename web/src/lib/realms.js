const onyx = {
  id: "onyx",
  network: "Onyx testnet",
  chainId: "onyx-1",
  chainName: "Gno.land Onyx",
  realm: "gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1",
  app: "https://onyx.testnets.gno.land",
  rpc: "https://rpc.onyx.testnets.gno.land",
  faucet: "https://faucet.gno.land",
};
const gnodev = {
  id: "local",
  network: "Local gnodev",
  chainId: "dev",
  chainName: "Local gnodev",
  realm: "gno.land/r/evenhand/markets",
  app: "http://127.0.0.1:8888",
  rpc: "http://127.0.0.1:26657",
  faucet: "",
};

const NETWORK_KEY = "evenhand-network";
const params = new URLSearchParams(location.search);
let stored = null;
try {
  if (params.has("local")) sessionStorage.setItem(NETWORK_KEY, "local");
  if (params.has("onyx")) sessionStorage.removeItem(NETWORK_KEY);
  stored = sessionStorage.getItem(NETWORK_KEY);
} catch { /* Storage can be unavailable in private modes. */ }
const selected = params.has("local") || stored === "local" ? gnodev : onyx;
const realm = params.get("realm") ?? selected.realm;
const realmPattern = /^gno\.land\/r\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+$/;
export const deployment = {
  ...selected,
  realm,
  valid: realmPattern.test(realm),
  namereg: "gno.land/r/sys/namereg/v0",
  users: "gno.land/r/sys/users",
};

if (deployment.valid) {
  const marketPath = realm.slice("gno.land".length);
  const courtPath = marketPath.replace(/\/markets(\/[^/]+)?$/, "/court$1");
  deployment.markets = `${deployment.app}${marketPath}`;
  deployment.pmamm = `gno.land${marketPath.replace(/^\/r\//, "/p/").replace(/\/markets(\/[^/]+)?$/, "/pmamm$1")}`;
  if (courtPath !== marketPath) {
    deployment.court = `${deployment.app}${courtPath}`;
    deployment.courtRealm = `gno.land${courtPath}`;
  }
}

export function txUrl(hash) {
  return `${deployment.rpc}/tx?hash=0x${hash}`;
}

for (const link of document.querySelectorAll("[data-realm-link]")) {
  const destination = deployment[link.dataset.realmLink];
  if (!destination) continue;
  link.href = destination;
  link.dataset.resolved = "";
  link.hidden = false;
}

for (const label of document.querySelectorAll("[data-realm-network]")) {
  label.textContent = deployment.network;
}
