# Evenhand design and motion guide

## Visual language

Evenhand uses market outcomes, revealed ballots and transaction receipts as the page’s main visuals. The homepage opens on Court case #1, then makes the market board, case replay, recording and pricing model available as separate entry points. Keep the source and scope of the values visible wherever they appear.

| Role | Style |
| --- | --- |
| Paper and ink | `#f6f7f9` and `#151723` |
| Supporting text and rules | `#515569` and `#cbd0dd` |
| Hero verdict | Near-black `#0d1018`, an indigo evidence sheet, and lime `#e3fc8e` on the actual NO ruling and two revealed ballots. |
| Case replay | A pale lavender canvas with a four-step evidence ledger. A dark indigo summary follows the reading position on taller desktop windows. |
| Pricing | Two model instruments sit side by side when space allows. Navy and lavender mark the probability curve. Indigo and a dashed gray line differentiate the modeled losses. |
| Typography | Geist for headings and body. IBM Plex Mono for evidence labels, axes, and market prices. |
| Recording | A dark frame around the native video player, with a still from the recusal sequence, both Demo market outcomes and links to their Onyx records. |

The verdict and replay are a record of the December 8, 2026 signed Onyx walkthrough. The replay links to market #2, Court case #1 and public receipts. It retains this provenance when `?local` or `?realm=…` changes the market board’s network or package. The hero actions and the recording link to the case replay and to each other. The homepage’s configured Markets and Court links use the selected realm in `web/realms.mjs`.

The market board reads RPC data at page load. Keep its loading, empty, populated and fallback states distinct. A **Demo** tag is the realm record’s demo flag. Sample rows remain visible in the static page and return in a labeled fallback after a failed or invalid response. Both pricing charts use the project’s model and share the selected probability. Their values remain available as text.

## Reference decisions

The 223-frame DeepBook capture informed the dark-to-light page transitions, boundary markers and the use of a split composition to explain one idea at a time. Evenhand’s current scroll layout keeps the evidence cards in the document flow and pins their summary alongside them. The reference frames and private playback viewer live at `design/references/deepbook/` in the development workspace. [DeepBook on Awwwards](https://www.awwwards.com/sites/deepbook)

Grids uses asymmetric alignment, horizontal rules and strong scale contrast. Evenhand applies these principles to the market table, case headings and evidence sheet. [Grids on Awwwards](https://www.awwwards.com/sites/grids-1)

## Motion rules

| Element | Implemented behavior |
| --- | --- |
| Hero verdict | A short entrance introduces the card and fills the two recorded ballot blocks. Counts and amounts are visible from the start. |
| Hero exit and market rule | Boundary markers spread and the indigo rule draws with viewport progress. Both reverse on upward scroll. |
| Case replay | The evidence marker and progress rule follow the chapter crossing the midpoint of the viewport. At 980 × 650 px and above, a sticky evidence sheet displays that chapter’s result. Chapters follow native document order. Anchors and disclosures retain their ordinary behavior. |
| Liquidity comparison | Scroll reveals the model paths. Focusing the comparison controls completes the paths so values and curves remain available during keyboard or pointer input. |

Scroll updates share one animation-frame scheduler. Respect `prefers-reduced-motion` in CSS and JavaScript, including when the preference changes while the page is open. Reduced motion and disabled JavaScript leave all evidence cards, native disclosures and the recording available in document order. Reduced motion draws the full chart paths immediately. With JavaScript disabled, static text examples replace both charts. [W3C guidance on reduced motion in JavaScript](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR40)

## Review checklist

- Open `#case` and each chapter directly. Scroll through the case in both directions, then resize across the sticky threshold.
- Use Tab and Enter to reach chapter links and disclosures. Check that scrolling preserves the focused element and expanded state. Use the model sliders with the keyboard and verify both readouts.
- Enable reduced motion during a replay and verify static case content and complete price paths. Check the homepage and native recording with JavaScript disabled.
- Verify populated, empty, loading and fallback board states, the Demo label and the configured realm links. Verify the case evidence URLs and demo playback on phones and desktop.
- Review the browser-rendered page before updating `docs/PROGRESS.md`.
