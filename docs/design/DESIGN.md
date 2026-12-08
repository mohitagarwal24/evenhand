# Evenhand design and motion guide

## Visual language

Evenhand presents market values and case evidence as the page's main visuals. Keep the headline literal, use short labels that help people read a chart or take an action, and give screenshots, demo data and live data distinct labels wherever they appear. The website's curve and charts use Evenhand's own pricing math.

| Role | Style |
| --- | --- |
| Paper and ink | `#f6f7f9` and `#151723` |
| Supporting text and rules | `#515569` and `#cbd0dd` |
| Hero and price instrument | Full-width near-black `#0d1018`, a navy model surface, lavender stems sampled from the price curve, and the selected probability in lime `#e3fc8e` |
| Court section | Cobalt `#283dc8` copy panel beside a near-black evidence grid. The same pale record surface displays the requirement, trader history, or tally. |
| Typography | Geist for headings and body. IBM Plex Mono for axes, market prices and status. |
| Layout | Integrated dark masthead and hero, bright market board, split court, aligned liquidity chart, and a cobalt footer with a large Evenhand wordmark. Stack on phones. |

The masthead links to the market board, court walkthrough, pricing chart and public source. The hero links to the deployed Markets and Court realms. `web/realms.mjs` supplies those links, the market board's RPC target and the presentation's realm links from one Onyx market path. The `?local` and `?realm=…` overrides use the same configuration. Without JavaScript, the hero links lead to the local board and walkthrough.

The market board names the data source and links realm rows to gnoweb. Loading and confirmed empty responses use a message panel. Sample rows appear in the static page and in a labeled fallback after an unavailable or invalid response. A row marked **Demo** is a realm record with its demo flag set. The court walkthrough uses native expandable rows paired with an evidence diagram for the selected stage. The hero and liquidity controls share the selected probability. The chart controls and legend expose values as text.

The demo page embeds the captioned recording and links to its two markets and court ruling. `web/realms.mjs` supplies those evidence links for the published Onyx deployment. The homepage court walkthrough links to the actual case when that deployment is selected.

## Reference decisions

The complete 223-frame sequence was reviewed in order. Frames 001–009 establish the dark mark field and the spreading markers at a section boundary. Frames 010–034 hold a split layout steady while copy and illustration advance, then release it into the page. Evenhand uses that pattern for rules, recusal and the tally. Frames 055–062 show the change from a dark market-stat section to light reading content and back. The final wordmark and cobalt surface recur in the last frames of each page. Hard cuts in the capture are page changes. The source frames and private playback viewer live at `design/references/deepbook/` in the development workspace. [DeepBook on Awwwards](https://www.awwwards.com/sites/deepbook).

Grids uses asymmetric alignment, horizontal rules and a strong scale contrast. Evenhand uses those principles in the market table and evidence panel. [Grids on Awwwards](https://www.awwwards.com/sites/grids-1)

## Motion rules

| Element | Implemented behavior |
| --- | --- |
| Hero exit | The two markers on the dark-to-light boundary move outward with scroll and return as the reader scrolls up. |
| Market divider | A cobalt stroke advances left to right with viewport progress and reverses when scrolling back. The table stays anchored beneath it. |
| Court evidence | The split arrives once. On desktop windows at least 1000 px wide and 740 px tall, the panel holds while scroll advances through rules, recusal, and the revealed tally, then releases into Pricing. Direct keyboard or pointer interaction hands stage selection to the reader. Shorter windows, mobile, reduced motion and disabled JavaScript keep the disclosures in normal page flow. |
| Liquidity comparison | Scrolling draws both actual loss paths from left to right. The grid, axes, controls and numerical values stay readable. Focusing either pricing slider completes the trace before interaction. |

Scroll-driven updates are batched with animation frames. Keep anchors, keyboard focus, disclosure controls and scrolling under the reader's control. Use the complete static state with reduced motion. Without JavaScript, show the sample market board, native court disclosures and text examples for the charts. Motion may reinforce a section's information, and the page should remain readable while it runs.

## Review checklist

- Scroll down and back up, test the page at mobile and desktop sizes, and open a deep link directly to the court.
- Use Tab and the keyboard to reach disclosures and move sliders. Confirm the selected value and both chart readouts update.
- Enable `prefers-reduced-motion` and check the chart paths and court evidence are immediately legible.
- Verify the loaded realm, confirmed empty, loading and fallback states. Verify demo labels with a populated response, check the configured Markets and Court links, and compare with the no-JavaScript sample board.
- Review the browser-rendered page before updating `docs/PROGRESS.md`.
