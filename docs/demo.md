# Release and demo checklist

All five `v1` packages are live. The signed local rehearsal covers both settlement paths. The Onyx deployment is ready for its first demo markets and public court case. [Onyx Markets](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1) · [Onyx Court](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/court/v1)

## Prepare the Onyx deployment

1. Choose a funded Onyx signing key and a fresh version path. For a new deployer, run `gnokey add evenhand-onyx`, keep the recovery phrase private, and select Onyx at the [Gno faucet](https://faucet.gno.land/). Check the signing address with `gnokey list` and confirm the chain on the [Onyx network reference](https://docs.gno.land/resources/gnoland-networks/).
2. Run `./scripts/deploy-onyx.sh --verify KEY v1` to test and lint the rewritten release. You can also pass the public deployer address in place of `KEY`. Verification sends no transactions.
3. Run `./scripts/deploy-onyx.sh --broadcast KEY v1` from a terminal where you can enter the key password. The script submits packages in dependency order. If a package is still pending when the script exits, look up the exact path in [Onyx GPAS](https://gpas.onyx.testnets.gno.land/) and rerun after activation. The script checks that an active package's source matches the release before advancing.
4. Confirm the new markets and court pages render and `MarketsJSON(0,6)` returns a valid result. Verify gas, storage deposits and a wallet trade on Onyx.

## Stage the walkthrough

Use the calls in [the local smoke script](../scripts/smoke-local.sh) as a reference for argument order. On Onyx use your versioned paths, wallets and network settings. Check the current [name registration price](https://onyx.testnets.gno.land/r/sys/namereg/v0). Demo accounts with a `nym-ehdemo` name prefix display a demo label on court pages. Start demo market titles with `[DEMO]`.

1. Register two eligible jurors and the trader as a juror. Wait until the chain advances to a block timestamp later than all three registrations before opening the jury market. Use a distinct proposer and challenger. Create the market with quorum two and time windows sufficient for the transactions.
2. Create a fact market on a near-future block height. Buy YES, observe that height before close, and redeem the shares. Save the public market and transaction links.
3. On the jury market, have the trader buy YES and sell the full share count from the buy receipt. Have the challenger buy NO before close. After close, have the creator propose YES and the challenger dispute it. Show the court rejecting a commitment from the former holder. Generate the eligible jurors' commitments locally and reveal their reasons once the reveal window begins.
4. Finalize the disputed market. Show the public NO ruling, the bond transfers on the finalization receipt, and the challenger's NO redemption. The former holder's redemption returns zero. Save the market, case and transaction links.

## Record and submit

- Open on the market's fixed rules and close time, then show the successful fact settlement.
- Spend the center of the demo on the trader recusal, the jurors' published reasons and payouts.
- Finish with the versioned import paths and the liquidity explainer.
- Verify that the public repository, deployed realm, README and demo video open in a signed-out browser. Submit those links and a short project description on DoraHacks.

## Update the public website

GitHub Pages serves `web/` from the `gh-pages` branch. After committing changes to `web/` on `main`, run `git subtree push --prefix=web origin gh-pages`. Check the public board, both realm links, and the presentation after the Pages build completes. [Evenhand website](https://mohitagarwal24.github.io/evenhand/)
