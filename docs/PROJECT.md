# Evenhand project and release plan

Evenhand is a reusable Gno settlement layer with a binary prediction market as its first user. Its central demonstration is a dispute in which an address that held shares is recused, eligible jurors reveal their committed votes with reasons, and redemption follows the published ruling.

The market and court run as Gno realms. gnoweb exposes source, state and actions. The browser site reads deployed markets and their linked court records through RPC. It also replays the verified Onyx dispute and explains the pricing model.

## Product scope

- **Trading.** A creator funds a market in ugnot and fixes its question, starting price, close time and settlement terms when it opens. Traders buy and sell YES or NO shares subject to explicit slippage bounds. Complete sets can be merged before close. The creator is the sole liquidity provider in V1, and fees and released liquidity are tracked separately.
- **Fact markets.** An eligible transaction can observe a block-height threshold, an address-balance threshold, an address registry record count, or an earlier market settling YES. The registry count includes deleted records. A qualifying observation before close settles YES. After close, an unobserved fact settles NO through a finalization transaction.
- **Jury markets.** Anyone can propose YES or NO with the exact bond and a reason within the proposal window. A different address can challenge with a matching bond. The market sends the court the opener's rules hash, cutoff and a frozen conflict set covering the creator, proposer, challenger and every recorded holder. An uncontested proposal becomes final after the challenge window. A missed proposal window closes INVALID.
- **Court.** A named account stakes before the market's eligibility cutoff. Eligible jurors make case-bound commitments and reveal their votes and reasons within the published windows. Quorum and a strict majority determine a decisive result. Ties, insufficient reveals and an expired dispute without a timely ruling settle INVALID. Displayed reasons come from revealed votes.
- **Payouts.** A winning share redeems for one ugnot. INVALID pays half a ugnot per share, rounded down once per redeemer. A decisive ruling that upholds the proposal returns the proposer's bond. A decisive ruling that overturns it, including a majority for INVALID, returns the challenger's bond. The majority shares the other bond, with any division remainder returned to the successful party. An inconclusive dispute refunds both bonds. Non-reveal penalties apply to juror stake independently of market collateral.
- **Reuse.** Other realms can import the pricing, share accounting, or jury package. A realm opening a court case supplies its own conflict set and eligibility cutoff.

## Architecture and important limits

| Module | Responsibility |
| --- | --- |
| `gno/p/evenhand/pmamm` | Gaussian pm-AMM, bounded whole-share quotes, and dynamic liquidity |
| `gno/p/evenhand/shares` | Complete sets, prior holder records, and redemption accounting |
| `gno/p/evenhand/jury` | Case-bound commitment hashes and quorum/majority rules |
| `gno/r/evenhand/court` | Juror registry, case eligibility, rulings, and stake penalties |
| `gno/r/evenhand/markets` | Custody, trades, fixed rules, fact observation, dispute bonds, and payouts |
| `web/` | Browser explainer, market board, pricing comparison, and presentation |

A complete YES/NO set is backed by one ugnot. Pricing uses the normal CDF of the reserve difference divided by liquidity. The quote compares the curve's reserve target before and after the trade, rounds costs up and payouts down, and searches a bounded integer share range for a budgeted buy. Complete-set accounting determines solvency independently of the floating-point quote. Dynamic liquidity scales with the square root of time remaining. The liquidity comparison illustrates the modeled loss to arbitrage under the paper's assumptions. [pm-AMM research](https://www.paradigm.xyz/writing/pm-amm) · [Uniform-Loss Automated Market Making for Prediction Markets](https://arxiv.org/abs/2607.17428)

Recusal works with the recorded addresses. Separate wallets can conceal conflicts. A qualifying fact must be observed by a successful transaction before close. The current market is binary and testnet-only, with bounded conflict histories and jury commitments. Store reveal secrets offline until the reveal window. See [contract access, funds, and limits](security.md).

## Stepwise release plan

### 1. Verify the core locally

- [x] Implement the pricing curve, complete-set ledger, case commitment and tally.
- [x] Run contract tests for trading and accounting, cutoff and conflicts, decisive and inconclusive settlement, and redemption.
- [x] Rehearse both signed local settlement paths and verify Render and JSON results. The jury rehearsal includes a rejected trader ballot and a NO ruling.

### 2. Finish and verify the browser experience

- [x] Build the market board, sample-data labels, court walkthrough, and interactive pricing comparison.
- [x] Finish the scroll-motion pass and verify desktop, mobile, keyboard controls and reduced motion.
- [x] Connect the published site to the deployed realm and verify the links and unavailable-data behavior. [Evenhand website](https://mohitagarwal24.github.io/evenhand/)
- [x] Refresh the presentation and README with actual Onyx links.
- [x] Add the final Onyx walkthrough and transaction links to the presentation and README. [Demo evidence](demo.md)
- [x] Put the signed court record on the homepage and link each step of the scroll replay to its public evidence. [Case replay](https://mohitagarwal24.github.io/evenhand/#case)
- [x] Link live jury markets to their canonical cases and load phase, deadlines, and published reasons on demand after checking case identity.

### 3. Deploy the contracts to Onyx

- [x] Select a funded signing key, a deployment address and a fresh version path. Generate a namespaced release copy and run `./scripts/deploy-onyx.sh --verify KEY VERSION`.
- [x] Publish `pmamm`, `shares`, `jury`, `court` and `markets` in dependency order and verify that all five packages are active on-chain.
- [x] Confirm the public Render pages and JSON from a fresh client. The initial deployment has zero markets and zero court cases.
- [x] Confirm the five active packages match the versioned source through the wallet-free deployment check. [Verification command](../README.md#verify-the-public-release)
- [x] Check transaction gas and storage on Onyx and place a wallet trade during demo seeding. [Onyx measurements](gas.md)
- [x] Register labeled demo jurors first, seed a fact and a jury market, and verify settlement, recusal, ruling, bond payouts and redemption in the deployed environment. [Demo evidence](demo.md)

### 4. Assemble the submission

- [x] Publish the source repository and verify a fresh clone. [Evenhand on GitHub](https://github.com/mohitagarwal24/evenhand)
- [x] Record the working Onyx demo. Show the fact path, the trader's rejected ballot, the court's reasons and the resulting payouts. [Captioned walkthrough](https://mohitagarwal24.github.io/evenhand/demo.html)
- [x] Verify the live realm, public source, README, working video and short description from a signed-out client. [Submission materials](demo.md)
- [ ] Submit to DoraHacks under Evenhand. Use the verified links for the release announcement. [Gnome Tavern](https://dorahacks.io/hackathon/gnome-tavern)

### 5. Evaluate post-hackathon work

- [ ] Verify reuse with an independently maintained two-party bounty or milestone escrow. The caller should record the fixed agreement and submitted evidence, open the case with its parties recused, and enforce its payout and timeout policies. Tavern Tab is one candidate for discussion. [Tavern Tab](https://github.com/Ipan8/tavern-tab) · [Kleros arbitration interfaces](https://docs.kleros.io/developers/arbitrable-apps/erc-792)
- [ ] Expose absolute proposal, challenge and backstop deadlines in a future market release so clients can show the next valid action throughout the whole lifecycle.
- [ ] Review custody, market incentives, costs and liveness independently before considering mainnet.
- [ ] Measure challenges, completed reveals, timeout incidence and fees before tuning bonds or voting windows. Track real direct realm usage separately from seeded demo activity and follow the organizer's retention requirements.
