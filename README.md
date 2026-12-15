# Evenhand

Evenhand is a settlement layer for prediction markets on Gno.land. A market commits to its rules when it opens. A disputed outcome goes to jurors who registered before that market existed. The court uses the market's address history to recuse everyone who has held a position, as well as the creator, proposer and challenger. The ruling and the reasons are public.

**Status** · `v1` is live on the Onyx testnet, and the website trades it from the Adena wallet. Two signed walkthrough markets settled on-chain. A former holder sold every YES share and remained ineligible to decide the dispute. Two eligible jurors revealed their reasons, and the ruling paid the winning NO holder. [Open Markets](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1) · [Read the court ruling](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/court/v1:case/1)

The website signs every realm call with the [Adena wallet](https://adena.app). Traders buy and sell with exact quotes, creators open markets, and jurors stake, seal and reveal votes. The site also replays the signed dispute and shows builders how to call the court. [Evenhand website](https://evenhand-court.vercel.app) · [Markets](https://evenhand-court.vercel.app/markets) · [Create a market](https://evenhand-court.vercel.app/create) · [Juror desk](https://evenhand-court.vercel.app/jury) · [Build](https://evenhand-court.vercel.app/build) · [Walkthrough and receipts](https://evenhand-court.vercel.app/demo)

## Run locally

Use [Gno v1.8.1](https://github.com/gnolang/gno/releases/tag/v1.8.1), Python 3, Bash and curl. Put `gno`, `gnodev` and `gnokey` on your PATH.

```bash
gno test ./gno/...
gno lint ./gno/...
./scripts/smoke-local.sh
```

The smoke script uses an isolated local node and disposable keys. It exercises the signed steps for two markets and verifies the final Render and JSON pages. It takes a few minutes while the commit and reveal windows elapse.

To explore gnoweb with an empty workspace, start `gnodev local` at the repo root and open [the market realm](http://127.0.0.1:8888/r/evenhand/markets) or [the court](http://127.0.0.1:8888/r/evenhand/court). Use the realm action links or send direct `gnokey maketx call` transactions.

## Run the website

The site in `web/` is a multipage Vite app with GSAP and Lenis for scroll motion. Use Node 20 or later.

```bash
cd web
npm install
npm run dev
```

Open [the local site](http://localhost:5173/). The site reads and signs against the published Onyx `v1` realm by default. Add `?local` to any page to switch the session to gnodev on `127.0.0.1:26657` with chain ID `dev`. Add `?onyx` to switch back. Add `?realm=gno.land/r/<address>/evenhand/markets/v1` to read another Onyx realm.

The site has no backend. It reads state with `vm/qeval` queries and quotes trades by running the realm's own pm-AMM functions in a query. Adena signs each `/vm.m_call`. Without Adena, every action opens the equivalent `gnokey maketx call` command.

`npm run build` redraws the isometric art in `public/art` and writes the static site to `web/dist`. `npm run art` redraws the art only. The site deploys to Vercel with `web` as the project root; [vercel.json](web/vercel.json) sets the build and clean URLs.

| Page | Content |
| --- | --- |
| `/` | The settlement stack as a pinned scroll scene, audiences and the Onyx results |
| `/markets` | Settlement types, the live board, pricing charts and wallet setup |
| `/market?id=N` | Price history, exact buy and sell quotes, your position and every settlement action |
| `/create` | A form for fact and jury markets that builds the exact realm call |
| `/portfolio` | Your shares in every market, with redemption |
| `/court` | The signed case replay, juror duties, bond flows and the dispute timeline |
| `/jury` | The juror desk: username, stake, sealed votes, reveals and finalization |
| `/build` | Package tabs, combinations with other realms and an integration sketch |
| `/demo` | The recorded walkthrough and every signed receipt |
| `/deck` | The presentation, also exported to [the deck PDF](docs/evenhand-deck.pdf) |

## Verify the public release

From a clone, this read-only check uses Bash and Python 3 to confirm that all five Onyx packages are active and that their runtime source matches the checkout after the namespace rewrite.

```bash
./scripts/deploy-onyx.sh --check g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx v1
```

The walkthrough checklist links to the signed transactions for both markets. [Onyx walkthrough evidence](docs/demo.md#signed-onyx-evidence)

## Open launch markets

`scripts/open-markets.sh` opens the launch markets from a local gnokey key. Without `--broadcast`, it prints the calls and the key's balance.

```bash
./scripts/open-markets.sh evenhand-onyx facts              # review
./scripts/open-markets.sh evenhand-onyx facts --broadcast  # sign once, open two fact markets
./scripts/open-markets.sh evenhand-onyx jury --broadcast   # after real jurors stake
```

The fact markets settle from chain data, so they need no jurors. A juror qualifies only for markets that open after their stake. For this reason, the jury set refuses to run until the court has at least 5 registered jurors. Set `EVENHAND_FUNDING` in ugnot to change the pool funding from 25 GNOT.

## Market lifecycle

1. A creator funds the market in ugnot with a starting price, fixed question, settlement rules and close time.
2. Traders buy or sell YES or NO with explicit slippage limits. Every complete YES/NO set is backed by one ugnot. The Gaussian pool scales liquidity as expiry approaches and releases shares to the creator.
3. For a fact market, anyone can record a qualifying observation before close. A missed observation settles NO. For an off-chain question, anyone can bond an outcome proposal, and a different address can post the matching bond to challenge it.
4. In a dispute, the court accepts commitments from eligible jurors, then reveals each vote and reason. Quorum and a strict majority decide the ruling. An inconclusive dispute settles INVALID and returns both bonds.
5. A winning share redeems for one ugnot. An INVALID market pays half a ugnot per share, rounded down once per address.

A juror needs a free Onyx username before staking. The [juror desk](https://evenhand-court.vercel.app/jury) claims the `nym-<name><3 digits>` name and stakes exactly 1,000,000 ugnot. It computes each vote hash in the browser and stores the salt in local storage. It also downloads a backup file, because a lost salt blocks the reveal and costs 20% of the stake. To hash a vote offline, run `python3 scripts/vote-hash.py DOMAIN ADDRESS VOTE`. Get the domain from `CommitDomain(id)`.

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
- [Onyx release and walkthrough checklist](docs/demo.md)

Recusal applies to on-chain addresses. A juror who uses an unrelated wallet to trade may escape detection. The pm-AMM model describes losses to arbitrage under its price-process assumptions. Use the project with testnet funds.
