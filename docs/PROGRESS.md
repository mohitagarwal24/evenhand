# Evenhand development progress

## Current stage

All five `v1` packages are active on Onyx and match the public runtime source after the namespace rewrite. Both signed walkthrough markets settled on Onyx. The website at [evenhand-court.vercel.app](https://evenhand-court.vercel.app) now signs every realm call with Adena. The launch fact markets need one signed run of `scripts/open-markets.sh`. A jury market needs at least two more staked jurors first. The DoraHacks entry still needs submission. [Onyx Markets](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1) · [Jury case](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/court/v1:case/1) · [Design guide](design/DESIGN.md)

## Verified work

| Area | Evidence |
| --- | --- |
| Contracts | Gno tests and lint passed across the five modules. The rewritten, versioned release also passed its tests. |
| Fact market | Onyx accepted a signed trade and height observation, settled YES, and paid 196,777 ugnot to the winner. |
| Jury market | Onyx rejected the former holder's ballot during simulation. The signed NO ruling returned the challenger bond, paid both jurors, and paid the challenger 974,110 ugnot for winning shares. The former holder received zero. |
| Market board | The signed jury market links to Court Case 1. Verified the on-demand case read with real Onyx and with fixtures for commit, reveal, finalization, absent legacy fields, and unavailable or mismatched court data. |
| Scroll motion | Chrome verified the four-stage replay in both directions, keyboard access, reduced-motion changes, static content without JavaScript, and layouts from 320 to 1440 px. |
| Website app | A local gnodev run drove every action through the site, with a test wallet that signs each Adena message with gnokey. It covered username claim, juror stake, fact and jury market creation, buys, sells, observation, redemption, proposal, challenge, recusal, sealed votes, reveal from a backup file, case finalization and market finalization. Buy and sell quotes matched the realm's fills within 0.1%. |
| Deployment | The `v1` release is active on Onyx. All 12 non-test Gno source files match. The public realm pages and JSON show both settled markets and the published court ruling. |

The [gas measurements](gas.md) distinguish signed local lifecycle calls from Onyx deployment receipts, initial realm storage, and signed Onyx lifecycle calls.

## Development log

### December 15 launch readiness

- Added an Adena wallet layer. It connects, adds or switches to `onyx-1`, signs `/vm.m_call` messages and links each transaction. Without Adena, each action shows the matching `gnokey` command.
- Added the market page, the create form, the portfolio and the juror desk. Quotes run the realm's pmamm functions in a `vm/qeval` query, so they match the fill. The juror desk hashes votes in the browser and saves each salt with a downloadable backup.
- Removed the illustrative fallback rows from the board. A failed read now shows a retry state. Renamed the demo labels to walkthrough labels.
- Added `scripts/open-markets.sh` to open the launch markets from a local key.


### December 10 multipage website

- Replaced the single page with a Vite multipage site for Vercel. The six pages are home, markets, court, build, demo and deck. Shared partials provide the head, nav and footer. [Site structure](design/DESIGN.md#site-structure)
- Added an isometric scene engine with canvas and SVG output. The home stack now morphs one scene through five states as the five statements change. The same scenes generate the 22 static illustrations.
- Added the Markets, Court and Build pages from the DeepBook Trade, token and Build layouts. Additions include Buy links on open rows, a bond donut from the case 1 receipts, package tabs and an integration sketch that uses the real `OpenCase` and `Result` signatures.
- The Court page and README now state that a juror needs a free `nym-` username before staking. `Register` rejects an unnamed account.
- Chrome checks passed at 1440 and 390 px on every page with no console errors and no horizontal overflow. Reduced motion and disabled JavaScript kept all statements, case content and receipts visible. The production build passed.

### December 10 DeepBook redesign

- Rebuilt the homepage in the DeepBook v2 layout: announcement bar, pill nav, mark-field hero, pinned settlement stack, audience cards, metric strip, light board and replay, build cards, dark pricing, ethos bars and cobalt footer. [Design guide](design/DESIGN.md)
- Added eight generated isometric illustrations, a live settled-market tile from `StatsJSON`, and a juror Register action link.
- Restyled the video page and rebuilt the 10-slide deck. Regenerated `evenhand-deck.pdf` from the browser deck.
- Chrome checks passed at 1440 and 390 px. The stack advanced and reversed in order, the pager reached its target, and the page had no errors. Reduced motion and disabled JavaScript left all five statements visible. Removed the unused `web/style.css`.

### December 9 submission verification

- Checked the organizer's current requirements and deadline. Consolidated the exact submission links and description in the demo checklist. [Submission fields](demo.md#dorahacks-short-description) · [Gnome Tavern requirements](https://dorahacks.io/hackathon/gnome-tavern/detail#what-your-submission-needs)
- Added a read-only `--check` mode to the deployment script. Verified all five live packages and rejected an absent version, malformed address, and local source drift without invoking Gno or gnokey. The existing namespaced `--verify` passed all tests and lint. [Verification command](../README.md#verify-the-public-release)
- Rechecked the public case, both settled markets, the two revealed NO votes, the bond transfers and both redemptions against Onyx RPC. The signed-out browser confirmed the hosted case preview, reduced motion, native video playback and public evidence links.
- A fresh public clone passed Gno tests, lint and the complete signed local rehearsal. The rehearsal verified the former holder's recusal, all three bond transfers, and both market redemptions. The remaining release step is confirming the DoraHacks submission from the submitter's account.

### December 9 public website update

- Published the replay, market case details and the video poster on GitHub Pages. The signed-out Chrome checks passed against the hosted site, including real Onyx votes, reverse scrolling, mobile playback, local and alternate realm routing, and historical links with JavaScript disabled. The hosted media matched the source files. Gno tests and lint passed across all five packages. [Case replay](https://mohitagarwal24.github.io/evenhand/#case) · [Demo video](https://mohitagarwal24.github.io/evenhand/demo.html)

### December 8 research after the Onyx walkthrough

- Verified that Onyx Market 2 and Court Case 1 share the same rules hash and that the case records the markets realm as its opener. Prioritized bringing the case link, phase, active deadline and published reasons onto the board using the deployed v1 API. Polymarket's resolution feed provides a comparable phase and request link. [Resolution API precedent](https://docs.polymarket.com/changelog/predictions)
- Identified a two-party escrow as a focused candidate for proving external court reuse. A future partner would enforce payouts in its own realm and define what happens after INVALID or a timeout. [Tavern Tab](https://github.com/Ipan8/tavern-tab) · [Kleros arbitration interfaces](https://docs.kleros.io/developers/arbitrable-apps/erc-792)

### December 8 court replay and market board

- The homepage opens on the signed Onyx ruling. The replay tracks four chapters as the reader scrolls and preserves the rules, recusal, reasons and payout evidence as readable content. The pricing model sits in its own section. The video page pairs playback with both market results and the canonical court record.
- Jury market rows link to the court case even after settlement. Expanding case details reads one record and checks its case ID, rules hash and opening realm before displaying the phase, deadline, ruling or revealed reasons. The canonical link remains available if the preview fails.
- The integration review checked live Onyx reads, sale and payout receipts, legacy and unavailable data, realm overrides, keyboard controls, reverse scrolling, reduced motion, and static content. All five Gno modules passed tests and lint.

### December 8 signed Onyx walkthrough

- Set up isolated, faucet-funded testnet demo signers. Registered the trader and two jurors before the jury market opened.
- Settled the block-height market YES and verified that the winning wallet redeemed 196,777 ugnot. [Fact market](https://onyx.testnets.gno.land/r/g12h65f028fwekfgx78pwphsa9agfmzzgszmh6kx/evenhand/markets/v1:m/1)
- Verified the former holder sold all 974,763 YES shares and had zero shares when the court rejected the ballot. The court published two NO votes with reasons. Verified the three bond transfers and the winning NO redemption against the public transaction receipts. [Signed Onyx evidence](demo.md#signed-onyx-evidence)
- Added a regression test for a decisive INVALID ruling. It checks the challenger bond return, the majority's share of the proposer bond, and the division remainder. All five Gno modules passed tests and lint.
- Recorded a 1:54 captioned walkthrough from the public Onyx pages and the verified receipts. Added the demo page, linked the homepage and presentations to the settled records, and added short submission copy to the demo checklist.
- Published the recording on GitHub Pages. In a signed-out browser, the market board returned both settled rows. Verified video playback and seeking on mobile and desktop. The hosted MP4 matched the source file byte for byte.

### December 8 Onyx activation and review

- Verified the five active package paths, source files, public gnoweb pages, and empty market and court JSON results against Onyx. The user signed the package submissions.
- The product review found that `v1` implements the chosen reusable settlement layer and binary market. Earlier sketches for a pluggable resolver and a predicted-versus-realized LP loss meter are beyond this release's four typed facts and model comparison.
- The contract review confirmed local tests and lint. It identified the need to document bond treatment for a decisive INVALID ruling and wait for a later block timestamp after juror registration. Both are now in the release documentation.
- Extended the signed local rehearsal to check each bond recipient against the finalization receipt. Both settlements, the former holder's recusal, bond transfers, exact redemptions and the public Render results passed.
- Refined the website and connected the board to the Onyx `v1` realm. Chrome verified the actual empty realm response, marked sample and fallback states, six viewport widths, keyboard controls, and reduced motion. The 10-page PDF deck now links to both realms.
- Published the website and browser presentation on GitHub Pages. Verified the hosted pages and live Onyx board on desktop and mobile in a signed-out browser. [Evenhand website](https://mohitagarwal24.github.io/evenhand/)

### December 8 release review

- Confirmed the December 18, 2026 at 01:00 UTC deadline. The live testnet realm and demo video are the remaining submission deliverables. [DoraHacks submission requirements](https://dorahacks.io/hackathon/gnome-tavern/detail#what-your-submission-needs)
- Reran Gno v1.8.1 tests and lint on all five modules, both at their local paths and in a versioned release with a test address. Chrome passed the responsive layout, chart input, court staging, keyboard navigation and fallback checks. Verified the 223 reference frames and the backup manifest.
- Updated the deploy script to verify a release using a public address and query Onyx by exact package path. The read-only Onyx checks distinguished active, inert and absent packages, rejected differing active source, and confirmed the external dependencies are active.
- Expanded and reran the signed rehearsal. It verified the full YES sale, the former holder's recusal, exact fact and jury redemption amounts, and both settled Render pages. The reveal and finalization calls now wait for the actual case deadlines. The script prints transaction hashes and storage fees.
- Published the application and its documentation and verified a fresh clone. [Public repository](https://github.com/mohitagarwal24/evenhand)

### Workspace and scroll-motion pass

- Set up a canonical [idea and release plan](PROJECT.md) and [design and motion guide](design/DESIGN.md).
- Preserved the first two Discord posts as sent based on the user's confirmation. The private workspace log holds drafts, channels and replies.
- Secured the original research inputs and full DeepBook motion sequence before workspace cleanup.
- Connected the market divider and pricing paths to scroll. Added the court panel's one-time entrance and static chart examples. Verified browser behavior and scroll scheduler checks.
- Confirmed that all 27 contract, deployment script and Gno workspace files match the pre-cleanup snapshot.

### Full DeepBook sequence review and homepage redesign

- Reviewed all 223 supplied captures in order. Added a private frame-by-frame player beside the originals, with playback, scrubbing and chapter links.
- Reworked the homepage around a full-width dark hero, a reserve-difference plot with sampled stems, a bright market board, and a cobalt wordmark footer.
- Adapted the observed split-panel hold to the Court. Its rules, recusal and tally advance during the hold on taller desktop windows. Native controls take over when the visitor interacts, and mobile and reduced-motion layouts use the regular page flow.
- Checked the boundary animation and its reverse, pricing input, section links and layout across five viewport widths. Checked the court hold and release, disclosure controls, and full static fallbacks in Chrome. Tested the private player's seeking, stepping and playback.
