# Evenhand

Evenhand is a settlement layer for prediction markets on Gno.land. A market commits to its rules when it opens. A disputed outcome goes to jurors who registered before that market existed. The court uses the market's address history to recuse everyone who has held a position, as well as the creator, proposer and challenger. The ruling and the reasons are public.

**Status** · `v1` is live on the Onyx testnet. Two signed demo markets settled on-chain. A former holder sold every YES share and remained ineligible to decide the dispute. Two eligible jurors revealed their reasons, and the ruling paid the winning NO holder. [Open Markets](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1) · [Read the court ruling](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/court/v1:case/1)

Open a jury market's court record from the live board, replay the signed dispute with its receipts, or explore the pricing model. [Evenhand website](https://mohitagarwal24.github.io/evenhand/) · [Case replay](https://mohitagarwal24.github.io/evenhand/#case) · [Watch the demo](https://mohitagarwal24.github.io/evenhand/demo.html)

## Run locally

Use [Gno v1.8.1](https://github.com/gnolang/gno/releases/tag/v1.8.1), Python 3, Bash and curl. Put `gno`, `gnodev` and `gnokey` on your PATH.

```bash
gno test ./gno/...
gno lint ./gno/...
./scripts/smoke-local.sh
```

The smoke script uses an isolated local node and disposable keys. It exercises the signed steps for two markets and verifies the final Render and JSON pages. It takes a few minutes while the commit and reveal windows elapse.

To explore gnoweb with an empty workspace, start `gnodev local` at the repo root and open [the market realm](http://127.0.0.1:8888/r/evenhand/markets) or [the court](http://127.0.0.1:8888/r/evenhand/court). Use the realm action links or send direct `gnokey maketx call` transactions.

To run the web explainer, use `python3 -m http.server 4173 --directory web` and open [the local site](http://127.0.0.1:4173/). The board reads the published Onyx `v1` realm by default and labels sample and demo data. Add `?local` while the default gnodev RPC is running, or add `?realm=gno.land/r/<address>/evenhand/markets/v1` to read another Onyx realm.

## Verify the public release

From a clone, this read-only check uses Bash and Python 3 to confirm that all five Onyx packages are active and that their runtime source matches the checkout after the namespace rewrite.

```bash
./scripts/deploy-onyx.sh --check g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx v1
```

The demo checklist links to the signed transactions for both markets. [Onyx demo evidence](docs/demo.md#signed-onyx-evidence)

## Market lifecycle

1. A creator funds the market in ugnot with a starting price, fixed question, settlement rules and close time.
2. Traders buy or sell YES or NO with explicit slippage limits. Every complete YES/NO set is backed by one ugnot. The Gaussian pool scales liquidity as expiry approaches and releases shares to the creator.
3. For a fact market, anyone can record a qualifying observation before close. A missed observation settles NO. For an off-chain question, anyone can bond an outcome proposal, and a different address can post the matching bond to challenge it.
4. In a dispute, the court accepts commitments from eligible jurors, then reveals each vote and reason. Quorum and a strict majority decide the ruling. An inconclusive dispute settles INVALID and returns both bonds.
5. A winning share redeems for one ugnot. An INVALID market pays half a ugnot per share, rounded down once per address.

Jurors can hash a vote offline using `python3 scripts/vote-hash.py DOMAIN ADDRESS VOTE`. Get the domain from the case page or `CommitDomain(id)`. Save the salt and exact reason for the reveal, and use a fresh salt for every vote.

## Components

| Component | Purpose |
| --- | --- |
| [pmamm](gno/p/evenhand/pmamm) | Binary Gaussian curve, integer quotes and liquidity schedule |
| [shares](gno/p/evenhand/shares) | Complete sets, balances, position history and redemption |
| [jury](gno/p/evenhand/jury) | Case-bound commitments, votes with reasons and tally |
| [court](gno/r/evenhand/court) | Staked juror registry, case eligibility, published rulings |
| [markets](gno/r/evenhand/markets) | Collateral, trading, fact observations and bonded disputes |

The pricing math follows [Paradigm's pm-AMM](https://www.paradigm.xyz/writing/pm-amm) and the [paper by Moallemi, Robinson and Zhu](https://arxiv.org/abs/2607.17428). Integer complete sets determine what can be redeemed. The price calculation cannot create unbacked shares.

## Release details

- [Project idea and stepwise release plan](docs/PROJECT.md)
- [Development progress](docs/PROGRESS.md)
- [Design and motion guide](docs/design/DESIGN.md)
- [Presentation deck](docs/evenhand-deck.pdf)
- [Access, funds and tested limits](docs/security.md)
- [Local transaction measurements](docs/gas.md)
- [Onyx release and demo checklist](docs/demo.md)

Recusal applies to on-chain addresses. A juror who uses an unrelated wallet to trade may escape detection. The pm-AMM model describes losses to arbitrage under its price-process assumptions. Use the project with testnet funds.
