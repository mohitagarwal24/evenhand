# Evenhand design and motion guide

## Visual language

The website follows the DeepBook v2 layout language across six pages. Each page uses a black hero, cobalt panels, light reading sections and a cobalt footer. Every number on the site comes from the Onyx record, a realm query or the project's own pricing model.

| Token | Value | Use |
| --- | --- | --- |
| Blue | `#246eec`, hover `#3b80f5`, soft `#8fb4ff` | Announcement bar, CTAs, stack panel, number badges, footer |
| Black and card | `#000`, `#1a1a1a`, panel `#111313`, line `#2a2d2d` | Heroes, cards, code, pricing, ethos |
| Paper | `#fffffb`, muted `#666866`, line `#dcddd7` | Board, case replay, combinations, setup |
| Tile gray | `#6b757e` | Third metric tile and gray art tiles |
| Type | Geist for headings and body. Geist Mono for labels, axes, prices and code. | All pages |

## Site structure

The site is a Vite multipage app in `web/`. A small Vite plugin inserts the shared head, nav and footer from `web/partials/`. It also marks the current page in the nav from `<body data-page>`.

```mermaid
flowchart TD
  pages["Page HTML: index, markets, market, create, portfolio, court, jury, build, demo, deck"] --> partials["partials/: head, nav, footer"]
  pages --> scripts["src/pages/*.js"]
  scripts --> site["src/lib/site.js: Lenis, GSAP, reveals"]
  scripts --> iso["src/iso/: engine, morph, scenes"]
  scripts --> data["src/lib/board.js and chain.js: vm/qeval reads and quotes"]
  scripts --> wallet["src/lib/wallet.js: Adena signing"]
  data --> rpc["Onyx RPC"]
  wallet --> adena["Adena extension"]
  adena --> rpc
  iso --> art["scripts/draw-art.js writes public/art/*.svg"]
```

| Module | Responsibility |
| --- | --- |
| `src/lib/site.js` | Starts Lenis, registers GSAP plugins, runs the page setup, then the shared reveals. Handles the nav, announcement and reduced-motion changes. |
| `src/iso/engine.js` | Projects boxes, cylinders, planes, lines and studs to isometric polygons. Draws them to a canvas or an SVG string. |
| `src/iso/morph.js` | Interpolates scene states and redraws a canvas for a scroll value. |
| `src/iso/scenes.js` | Holds the five-state settlement stack, the assembly scene and the static illustrations. |
| `src/lib/board.js` | Reads `MarketsJSON`, `StatsJSON`, `CaseJSON` and `CasesJSON` from the realm and builds the board. A failed read shows a retry state, never sample data. |
| `src/lib/chain.js` | Parses typed `vm/qeval` results, reads market terms and positions, quotes trades with the pmamm package and computes vote hashes. |
| `src/lib/wallet.js` | Connects Adena, adds or switches the network, signs `/vm.m_call` messages and shows transaction toasts. Without Adena it shows the `gnokey` command. |
| `src/lib/realms.js` | Selects Onyx or gnodev for the session and derives the court and pmamm paths from the market realm. |
| `src/lib/field.js` | Draws the hero fields: `rain`, `rise`, `grid`, `dots` and `arc`. Each field pauses off-screen. |

| Page | Sections |
| --- | --- |
| `/` | Rain hero, pinned settlement stack, audience cards, block assembly with Onyx metrics, verification, ethos |
| `/markets` | Arc hero with card, settlement types, live board, why traders, pricing charts, primer cards, wallet setup |
| `/court` | Dots hero, court metrics, signed case replay, juror duties, bond donut, timeline, join cards |
| `/build` | Grid hero with card, why builders, package tabs, stacking combination cards, integration sketch, start cards |
| `/market?id=N` | Header chips, price chart, settlement actions by phase, sealed terms, trade panel and position panel |
| `/create` | Settlement type, question and rules, condition or dispute terms, pool funding and a send summary |
| `/portfolio` | One row per market with shares, value and a Redeem button |
| `/jury` | Join steps, court cases with eligibility, seal, restore, reveal and finalize actions |
| `/demo` | Walkthrough video, two outcome cards and the six signed receipts |
| `/deck` | Ten 1600 × 900 slides with keyboard navigation and print styles |

Run `npm run art` after you change a scene in `scenes.js`. The build also runs it.

## Motion rules

The settlement stack is the main scroll scene. It pins the section and scrubs one isometric scene through five states while the statements change.

| Element | Module | Behavior |
| --- | --- | --- |
| Settlement stack | `pages/home.js`, `iso/morph.js` | The section pins for 3.6 viewport heights. Each statement holds, then the art morphs to the next state over the middle 64% of its scroll range. The text lines rise out of masks. Pager buttons scroll to each state. |
| Block assembly | `pages/home.js` | The section pins for 0.9 viewport height. Studded plates drop onto the base, then the blue block lands. |
| Case replay | `pages/court.js` | The chapter in the reading position becomes active. At 980 × 650 px and above, a sticky blue panel shows the chapter result. |
| Bond donut | `pages/court.js` | The arcs draw in once when the chart enters the viewport. |
| Combination cards | `pages/build.js` | Each card sticks below the nav. The card shrinks and dims while the next card covers it, at 861 px and wider. |
| Package tabs | `pages/build.js` | Arrow keys, Home and End move between tabs. The panel art rises in on change. |
| Headings and cards | `lib/site.js` | `data-split` headings reveal by line. `data-reveal` and `data-stagger` blocks rise in once. |
| Boundary squares | `lib/site.js` | The two squares spread with scroll progress and return on upward scroll. |

Create pinned ScrollTriggers before the shared reveals. Otherwise the reveals measure positions without the pin spacing. `startSite(setup)` enforces this order.

The site MUST respect `prefers-reduced-motion` in CSS and JavaScript, including changes while the page is open. With reduced motion, Lenis and all pins stay off. Fields draw one static frame. The stack shows five statements with five static illustrations. With JavaScript disabled, every statement, the case content, the receipts and the recording stay readable in document order. [W3C guidance on reduced motion in JavaScript](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR40)

## Reference decisions

The 223-frame DeepBook capture is the source for the page set, the pinned split panel with morphing art, the hero cards, the stacking cards, the metric strip and the cobalt footer. The reference frames live at `design/` in the development workspace. [DeepBook v2](https://deepbook-v2-wip.webflow.io/) · [DeepBook on Awwwards](https://www.awwwards.com/sites/deepbook)

| DeepBook page | Evenhand page |
| --- | --- |
| Home | `/` |
| Trade | `/markets` |
| Build | `/build` |
| DEEP token | `/court`, with bond flows in place of token distribution |

## Review checklist

- Scroll the stack down and up. Expect states 1 to 5, then 5 to 1. Click each pager button.
- Dismiss the announcement and reload. Expect the bar to stay hidden for the session.
- Check each page at 390 px. Expect no horizontal overflow.
- Enable reduced motion. Expect no pins, static fields and five visible statements.
- Disable JavaScript. Expect five statements, the case replay text and static chart examples.
- Check the settled tile against `StatsJSON` and the Register link against the court realm.
- Run `npm run build` and `npm run preview`. Open every page and check the console.
- Render `/deck` at 1600 × 900 and export the PDF. Check all ten slides.
