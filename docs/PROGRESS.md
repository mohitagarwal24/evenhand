# Evenhand development progress

## Current stage

The Gno contracts have passed both signed settlement paths on a local chain. The browser site has a market board, an interactive curve comparison, a court walkthrough, and scroll-linked motion. The source is public. Onyx credited the `evenhand-onyx` signing address, and all five `v1` paths were available at preflight. The next step is to sign the package submissions and check GPAS activation. [Public repository](https://github.com/mohitagarwal24/evenhand)

## Verified work

| Area | Evidence |
| --- | --- |
| Contracts | Gno tests and lint passed across the five modules. The rewritten, versioned release also passed its tests. |
| Fact market | Signed local trades, observation of a Gno chain fact, YES settlement and redemption passed. |
| Jury market | Signed local proposal and dispute, recusal after the trader sold every share, eligible reveals, a NO ruling, and the challenger's winning redemption passed. The former holder received zero. The contract suite checks bond refunds when quorum is missed. |
| Market board | Earlier browser checks exercised live local RPC, populated results, an empty realm, fallback labels and the gnoweb links. |
| Scroll motion | Offline Chrome verified the market rule and canvas traces in both scroll directions, the one-time court entry, keyboard use, reduced motion, and static content with JavaScript disabled. Layout checked at 320, 390, 768, 1024 and 1440 px. |
| Deployment | The funded `evenhand-onyx` `v1` release passed namespaced tests and lint. Signing, GPAS activation, and live wallet verification are pending. |

The signed run's [gas measurements](gas.md) are local observations. Collect Onyx measurements after activation.

## Development log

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
