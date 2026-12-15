# Release and demo checklist

All five `v1` packages are live. The signed Onyx walkthrough settled a block-height market and a challenged jury market. All accounts in this walkthrough used faucet-funded testnet tokens. [Watch the walkthrough](https://evenhand-court.vercel.app/demo) · [Onyx Markets](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1) · [Onyx Court](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/court/v1)

## Signed Onyx evidence

| Step | Verified result | Public evidence |
| --- | --- | --- |
| Height observation | The chain reached block 1,718,397. A signed observation before close settled the market YES. The buyer redeemed 196,777 ugnot. | [Fact market](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1:m/1) · [Observation receipt](https://rpc.onyx.testnets.gno.land/tx?hash=0x0EF0994D2CF219432982743D374ECF0CD3F2192B97AA34A9411AE7DB4D95A176) · [Redemption receipt](https://rpc.onyx.testnets.gno.land/tx?hash=0x67334456DDF0B1459A67EC3EAAF393B6968A4ADC0C431A9E8031780957E6A381) |
| Full exit and recusal | The trader sold all 974,763 YES shares. A state query returned zero shares, and Onyx rejected the ballot during transaction simulation with `conflicted`. | [Full sale receipt](https://rpc.onyx.testnets.gno.land/tx?hash=0xF5D3EE76943E21EE51E43D42FEE36A15769E446661061AED6409B14DEB07E01D) · [Court case and recusal list](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/court/v1:case/1) |
| Ruling and bond transfers | Two eligible jurors revealed NO with reasons. The challenger recovered 1,000,000 ugnot. Each juror received 500,000 ugnot from the proposer bond. | [Court ruling](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/court/v1:case/1) · [Finalization receipt](https://rpc.onyx.testnets.gno.land/tx?hash=0x28AC8BA18EF41C7317B55D5F689FC5E93CC113FCA777460BADA3EC94EB21CF07) |
| Winning redemption | The challenger redeemed 974,110 ugnot from the winning NO position. The former holder received zero. | [Jury market](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1:m/2) · [Winning redemption receipt](https://rpc.onyx.testnets.gno.land/tx?hash=0x3D9758522086587A9E77FB1217D768BDCBF8D18BEEF94B6CBB079D901017ADD5) · [Former holder receipt](https://rpc.onyx.testnets.gno.land/tx?hash=0x8C792777D1EDE7A06B05C3BCD68E22E17782EACF20A6F3CA22AB1D9D2D8BA698) |

## DoraHacks short description

Evenhand is a prediction market on Gno.land with rules fixed at opening. A wallet that ever held shares in a disputed market sits out, even after selling every share. Eligible jurors seal their votes and publish their reasons when they reveal. The Onyx demo shows the rejected ballot, the public ruling and the payouts.

| Submission field | Use |
| --- | --- |
| Project name | Evenhand |
| Testnet deployment | [Onyx Markets realm](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1) |
| Public repository | [Evenhand on GitHub](https://github.com/mohitagarwal24/evenhand) |
| Demo video | [Captioned walkthrough](https://evenhand-court.vercel.app/demo) · [Direct MP4](https://evenhand-court.vercel.app/evenhand-onyx-demo.mp4) |
| Website | [Evenhand](https://evenhand-court.vercel.app) |
| Court evidence | [Signed case replay](https://evenhand-court.vercel.app/court#case) · [Onyx court ruling](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/court/v1:case/1) |

Submit through the Gnome Tavern event page by December 18, 2026 at 01:00 UTC. Keep the BUIDL link or confirmation so the submission can be verified. [Gnome Tavern on DoraHacks](https://dorahacks.io/hackathon/gnome-tavern/detail)

## Prepare the Onyx deployment

1. Choose a funded Onyx signing key and a fresh version path. For a new deployer, run `gnokey add evenhand-onyx`, keep the recovery phrase private, and select Onyx at the [Gno faucet](https://faucet.gno.land/). Check the signing address with `gnokey list` and confirm the chain on the [Onyx network reference](https://docs.gno.land/resources/gnoland-networks/).
2. Run `./scripts/deploy-onyx.sh --verify KEY v1` to test and lint the rewritten release. You can also pass the public deployer address in place of `KEY`. Verification sends no transactions.
3. Run `./scripts/deploy-onyx.sh --broadcast KEY v1` from a terminal where you can enter the key password. The script submits packages in dependency order. If a package is still pending when the script exits, look up the exact path in [Onyx GPAS](https://gpas.onyx.testnets.gno.land/) and rerun after activation. The script checks that an active package's source matches the release before advancing.
4. Confirm the new markets and court pages render and `MarketsJSON(0,6)` returns a valid result. Verify gas, storage deposits and a wallet trade on Onyx.

Run `./scripts/deploy-onyx.sh --check ADDRESS VERSION` to confirm all five packages are active and that their runtime source matches the namespaced local files. This check takes a public address and performs read-only RPC queries.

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

Vercel builds `web/` with `npm run build` and serves `web/dist`. Set the project root directory to `web`, or run `npx vercel --prod` from `web/` after `vercel login`. After each deployment, check the live board, a market page quote, the wallet connection, the juror desk, both realm links and the deck. [Evenhand website](https://evenhand-court.vercel.app)

To refresh the deck PDF, run the site locally, open `/deck` and print it to PDF at 1600 × 900 with background graphics on. Save the file over `docs/evenhand-deck.pdf`.
