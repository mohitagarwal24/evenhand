const onyx = {
  network: "Onyx testnet",
  realm: "gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1",
  app: "https://onyx.testnets.gno.land",
  rpc: "https://rpc.onyx.testnets.gno.land",
  factMarketId: 1,
  juryMarketId: 2,
  demoCaseId: 1,
};
const gnodev = {
  network: "Local gnodev",
  realm: "gno.land/r/evenhand/markets",
  app: "http://127.0.0.1:8888",
  rpc: "http://127.0.0.1:26657",
};

const params = new URLSearchParams(location.search);
const selected = params.has("local") ? gnodev : onyx;
const realm = params.get("realm") ?? selected.realm;
const realmPattern = /^gno\.land\/r\/(?:[a-z0-9_-]+\/)*[a-z0-9_-]+$/;
export const deployment = { ...selected, realm, valid: realmPattern.test(realm) };

if (deployment.valid) {
  const marketPath = realm.slice("gno.land".length);
  const courtPath = marketPath.replace(/\/markets(\/[^/]+)?$/, "/court$1");
  deployment.markets = `${deployment.app}${marketPath}`;
  if (courtPath !== marketPath) {
    deployment.court = `${deployment.app}${courtPath}`;
    deployment.courtRealm = `gno.land${courtPath}`;
  }
  if (selected === onyx && realm === onyx.realm) {
    deployment.demoFact = `${deployment.markets}:m/${onyx.factMarketId}`;
    deployment.demoJury = `${deployment.markets}:m/${onyx.juryMarketId}`;
    deployment.demoCase = `${deployment.court}:case/${onyx.demoCaseId}`;
  }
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
