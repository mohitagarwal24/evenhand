const hidden = { opacity: 0 };
const t = (base, states, win) => ({ base, states, win });

const PILLARS = [[52, 62], [148, 62], [52, 138], [148, 138]];
const TILE_B = { x: 44, y: 104, w: 66, d: 66 };

/** Five states: trade, sealed rules, recusal, sealed votes, payout. */
export const settlementStack = [
  t({ type: "box", layer: 0, x: 0, y: 0, w: 200, d: 200, color: "blue" },
    [{ z: 0, h: 26 }, { z: 0, h: 84 }, { z: 0, h: 46 }, { z: 0, h: 12 }, { z: 0, h: 12 }],
    [[0.15, 0.75], [0.05, 0.6], [0.1, 0.55], [0, 1]]),

  t({ type: "box", layer: 2, x: 48, y: 56, w: 104, d: 88, h: 12, color: "white" },
    [{ z: 26 }, { z: 170, opacity: 0, ghost: 1 }, { z: 170, opacity: 0, ghost: 1 }, { z: 170, opacity: 0 }, { z: 170, opacity: 0 }],
    [[0, 0.55]]),
  t({ type: "cyl", layer: 2, x: 76, y: 100, r: 19, h: 30, color: "white" },
    [{ z: 38 }, { z: 186, opacity: 0, ghost: 1 }, { z: 186, opacity: 0 }, { z: 186, opacity: 0 }, { z: 186, opacity: 0 }],
    [[0, 0.5]]),
  t({ type: "cyl", layer: 2, x: 124, y: 100, r: 19, h: 30, color: "black" },
    [{ z: 38 }, { z: 186, opacity: 0, ghost: 1 }, { z: 186, opacity: 0 }, { z: 186, opacity: 0 }, { z: 186, opacity: 0 }],
    [[0.04, 0.54]]),

  t({ type: "box", layer: 1, color: "white", lines: { n: 5, x0: 0.14, x1: 0.86, y0: 0.2, y1: 0.8 } },
    [
      { x: 36, y: 46, w: 128, d: 108, z: 26, h: 0, opacity: 0, lineOp: 0 },
      { x: 36, y: 46, w: 128, d: 108, z: 84, h: 4, opacity: 1, lineOp: 1 },
      { x: 36, y: 46, w: 128, d: 108, z: 46, h: 0, opacity: 0, lineOp: 0 },
      { x: 6, y: 6, w: 188, d: 188, z: 12, h: 3, opacity: 1, lineOp: 1, lines: { n: 6, x0: 0.5, x1: 0.9, y0: 0.18, y1: 0.82 } },
      { x: 6, y: 6, w: 188, d: 188, z: 12, h: 3, opacity: 1, lineOp: 0, lines: { n: 6, x0: 0.5, x1: 0.9, y0: 0.18, y1: 0.82 } },
    ],
    [[0.45, 0.95], [0, 0.4], [0.35, 0.85], [0, 0.4]]),

  ...PILLARS.map(([x, y], i) => t({ type: "cyl", layer: 2, x, y, color: "pillar" },
    [
      { z: 26, r: 7, h: 0, opacity: 0, color: "white" },
      { z: 88, r: 7, h: 1.5, opacity: 1, color: "white" },
      { z: 46, r: 13, h: 76, opacity: 1 },
      { z: 12, r: 10, h: 0, opacity: 0 },
      { z: 12, r: 10, h: 0, opacity: 0 },
    ],
    [[0.72 + i * 0.05, 1], [0.25 + i * 0.06, 0.85 + i * 0.03], [0, 0.45]])),

  t({ type: "cyl", layer: 2, x: 100, y: 100, color: "white", ghost: 1, mark: "x" },
    [
      { z: 88, r: 13, h: 0, opacity: 0 },
      { z: 88, r: 13, h: 0, opacity: 0 },
      { z: 46, r: 13, h: 76, opacity: 1 },
      { z: 12, r: 13, h: 0, opacity: 0 },
      { z: 12, r: 13, h: 0, opacity: 0 },
    ],
    [[0, 1], [0.45, 1], [0, 0.4]]),

  t({ type: "plane", layer: 5, x: 30, y: 40, w: 140, d: 120 },
    [{ z: 88, opacity: 0 }, { z: 88, opacity: 0 }, { z: 122, opacity: 1 }, { z: 60, opacity: 0 }, { z: 60, opacity: 0 }],
    [[0, 1], [0.7, 1], [0, 0.3]]),

  t({ type: "box", layer: 3, color: "blue", slot: true, studs: { nx: 2, ny: 2, r: 9, h: 7 }, studOp: 0 },
    [
      { x: 20, y: 34, w: 58, d: 42, z: 90, h: 10, opacity: 0 },
      { x: 20, y: 34, w: 58, d: 42, z: 90, h: 10, opacity: 0 },
      { x: 20, y: 34, w: 58, d: 42, z: 90, h: 10, opacity: 0 },
      { x: 20, y: 34, w: 58, d: 42, z: 15, h: 10, opacity: 1 },
      { x: 112, y: 16, w: 72, d: 72, z: 92, h: 20, opacity: 1, slot: false, studOp: 1 },
    ],
    [[0, 1], [0, 1], [0.5, 1], [0.1, 0.8]]),
  t({ type: "box", layer: 2, color: "blue", slot: true },
    [
      { x: 20, y: 112, w: 58, d: 42, z: 90, h: 10, opacity: 0 },
      { x: 20, y: 112, w: 58, d: 42, z: 90, h: 10, opacity: 0 },
      { x: 20, y: 112, w: 58, d: 42, z: 90, h: 10, opacity: 0 },
      { x: 20, y: 112, w: 58, d: 42, z: 15, h: 10, opacity: 1 },
      { ...TILE_B, z: 15, h: 9, opacity: 1, color: "black", slot: false },
    ],
    [[0, 1], [0, 1], [0.6, 1], [0, 0.6]]),

  t({ type: "studs", layer: 2, x: 6, y: 6, w: 188, d: 188, nx: 6, ny: 6, r: 7, z: 15, color: "white", skip: [TILE_B.x, TILE_B.y, TILE_B.w, TILE_B.d] },
    [{ h: 0, opacity: 0 }, { h: 0, opacity: 0 }, { h: 0, opacity: 0 }, { h: 0, opacity: 0 }, { h: 6, opacity: 1 }],
    [[0, 1], [0, 1], [0, 1], [0.35, 0.9]]),

  ...[[112, 16], [184, 16], [112, 88], [184, 88]].map(([x, y], i) => t({ type: "line", layer: 4, dashed: true },
    [
      { pts: [[x, y, 92], [x, y, 92]], opacity: 0 },
      { pts: [[x, y, 92], [x, y, 92]], opacity: 0 },
      { pts: [[x, y, 92], [x, y, 92]], opacity: 0 },
      { pts: [[x, y, 92], [x, y, 92]], opacity: 0 },
      { pts: [[x, y, 15], [x, y, 92]], opacity: i === 0 ? 0 : 0.8 },
    ],
    [[0, 1], [0, 1], [0, 1], [0.6, 1]])),
];

/** Two states: scattered parts, then the assembled court. */
export const assembly = [
  t({ type: "box", layer: 0, x: 0, y: 0, w: 220, d: 220, h: 14, z: 0, color: "black" }, [{}, {}]),
  t({ type: "box", layer: 1, x: 6, y: 6, w: 100, d: 100, h: 12, color: "gray", studs: { nx: 3, ny: 3, r: 9, h: 7 } },
    [{ z: 70, x: -40, y: -10, opacity: 0.0 }, { z: 14, opacity: 1 }], [[0, 0.7]]),
  t({ type: "box", layer: 1, x: 114, y: 6, w: 100, d: 100, h: 12, color: "blue", studs: { nx: 3, ny: 3, r: 9, h: 7 } },
    [{ z: 150, opacity: 0 }, { z: 14, opacity: 1 }], [[0.15, 0.85]]),
  t({ type: "box", layer: 1, x: 6, y: 114, w: 100, d: 100, h: 12, color: "slate", studs: { nx: 3, ny: 3, r: 9, h: 7 } },
    [{ z: 110, opacity: 0 }, { z: 14, opacity: 1 }], [[0.08, 0.78]]),
  t({ type: "box", layer: 1, x: 114, y: 114, w: 100, d: 100, h: 12, color: "black", studs: { nx: 3, ny: 3, r: 9, h: 7 } },
    [{ z: 190, opacity: 0 }, { z: 14, opacity: 1 }], [[0.25, 1]]),
  t({ type: "box", layer: 3, x: 60, y: 60, w: 100, d: 100, h: 24, color: "blue", studs: { nx: 3, ny: 3, r: 10, h: 8 } },
    [{ z: 250, opacity: 0 }, { z: 33, opacity: 1 }], [[0.45, 1]]),
];

const box = (x, y, z, w, d, h, color, extra = {}) => ({ type: "box", x, y, z, w, d, h, color, ...extra });
const cyl = (x, y, z, r, h, color, extra = {}) => ({ type: "cyl", x, y, z, r, h, color, ...extra });
const stack = (x, y, z, n, color, extra = {}) => Array.from({ length: n }, (_, i) => cyl(x, y, z + i * 9, 18, 8, color, { layer: 1 + i * 0.01, ...extra }));

/** Static scenes: rendered to SVG for cards, fallbacks and the deck. */
export const statics = {
  "stack-0": { stack: 0 },
  "stack-1": { stack: 1 },
  "stack-2": { stack: 2 },
  "stack-3": { stack: 3 },
  "stack-4": { stack: 4 },
  traders: [
    box(0, 0, 0, 120, 120, 10, "black", { layer: 0 }),
    ...stack(32, 32, 10, 4, "white"),
    ...stack(88, 32, 10, 2, "black"),
    ...stack(32, 88, 10, 3, "blue"),
    ...stack(88, 88, 10, 5, "white"),
  ],
  jurors: [
    box(0, 0, 0, 130, 120, 10, "black", { layer: 0 }),
    box(20, 22, 10, 60, 60, 52, "white", { layer: 1, slot: true }),
    box(88, 18, 10, 30, 22, 8, "blue", { layer: 1 }),
    box(88, 50, 10, 30, 22, 8, "blue", { layer: 1 }),
    box(88, 82, 10, 30, 22, 8, "blue", { layer: 1, slot: true }),
  ],
  builders: [
    box(0, 0, 0, 120, 120, 10, "black", { layer: 0, studs: { nx: 4, ny: 4, r: 7, h: 5 }, studColor: "black" }),
    box(18, 18, 36, 56, 56, 16, "white", { layer: 2, studs: { nx: 2, ny: 2, r: 8, h: 6 } }),
    box(60, 54, 68, 56, 56, 16, "blue", { layer: 3, studs: { nx: 2, ny: 2, r: 8, h: 6 } }),
  ],
  fact: [
    box(0, 0, 0, 160, 120, 10, "blue", { layer: 0 }),
    ...[0, 1, 2, 3, 4].map((i) => box(14 + i * 28, 40, 10, 22, 40, 14 + i * 14, i === 4 ? "white" : "black", { layer: 1 })),
  ],
  jury: [
    box(0, 0, 0, 150, 150, 10, "blue", { layer: 0 }),
    box(44, 44, 10, 62, 62, 48, "white", { layer: 1, slot: true }),
    cyl(22, 22, 10, 10, 40, "pillar", { layer: 1 }),
    cyl(128, 22, 10, 10, 40, "pillar", { layer: 1 }),
    cyl(22, 128, 10, 10, 40, "pillar", { layer: 1 }),
    cyl(128, 128, 10, 10, 40, "white", { layer: 1, ghost: 1, mark: "x" }),
  ],
  court: [
    box(0, 0, 0, 160, 160, 12, "white", { layer: 0 }),
    box(10, 10, 12, 140, 140, 4, "blue", { layer: 1 }),
    box(50, 50, 16, 60, 60, 14, "black", { layer: 2 }),
    box(58, 58, 30, 44, 44, 34, "white", { layer: 3, lines: { n: 3, y0: 0.3, y1: 0.7 } }),
  ],
  verified: [
    box(0, 0, 0, 240, 150, 12, "black", { layer: 0 }),
    ...Array.from({ length: 6 }, (_, i) => box(10, 10 + i * 22, 12, 220, 16, 8, i === 2 ? "blue" : "slate", { layer: 1 + i * 0.01 })),
  ],
  coins: [
    ...stack(20, 20, 0, 6, "white"),
    ...stack(62, 20, 0, 3, "black"),
    ...stack(20, 62, 0, 4, "blue"),
    cyl(62, 62, 0, 18, 8, "blue", { layer: 1, ghost: 1 }),
  ],
  platform: [
    box(0, 0, 0, 160, 160, 18, "black", { layer: 0, studs: { nx: 4, ny: 4, r: 9, h: 5 }, studColor: "black" }),
    box(80, 0, 18, 80, 80, 10, "blue", { layer: 2, studs: { nx: 2, ny: 2, r: 9, h: 5 } }),
    box(0, 80, 18, 80, 80, 10, "white", { layer: 2, studs: { nx: 2, ny: 2, r: 9, h: 5 } }),
  ],
  pmamm: [
    box(0, 0, 0, 220, 70, 10, "black", { layer: 0 }),
    ...Array.from({ length: 11 }, (_, i) => {
      const x = (i - 5) / 2.2;
      const h = 8 + 90 * Math.exp(-x * x / 2);
      return box(8 + i * 19.4, 18, 10, 14, 34, h, i === 5 ? "white" : "blue", { layer: 1 });
    }),
  ],
  shares: [
    box(0, 0, 0, 160, 120, 10, "black", { layer: 0 }),
    ...[0, 1, 2].map((i) => box(18 + i * 46, 22, 10 + 0, 34, 34, 20 + i * 12, "white", { layer: 1 })),
    ...[0, 1, 2].map((i) => box(18 + i * 46, 66, 10, 34, 34, 56 - i * 12, "blue", { layer: 1 })),
  ],
  "jury-package": [
    box(0, 0, 0, 140, 140, 10, "white", { layer: 0 }),
    box(20, 20, 10, 46, 32, 10, "blue", { layer: 1, slot: true }),
    box(20, 64, 10, 46, 32, 10, "blue", { layer: 1, slot: true }),
    box(78, 20, 10, 46, 100, 3, "white", { layer: 1, lines: { n: 6, x0: 0.15, x1: 0.85, y0: 0.15, y1: 0.85 } }),
  ],
  escrow: [
    box(0, 0, 0, 140, 140, 10, "black", { layer: 0 }),
    box(30, 30, 10, 80, 80, 46, "blue", { layer: 1 }),
    box(52, 52, 56, 36, 36, 16, "white", { layer: 2, slot: true }),
  ],
  bounty: [
    box(0, 0, 0, 140, 140, 10, "white", { layer: 0 }),
    ...stack(40, 40, 10, 5, "blue"),
    box(70, 70, 10, 50, 50, 30, "black", { layer: 1 }),
  ],
  grants: [
    box(0, 0, 0, 140, 140, 10, "blue", { layer: 0 }),
    ...[0, 1, 2].map((i) => box(16 + i * 40, 30, 10, 28, 80, 20 + i * 22, i === 2 ? "white" : "slate", { layer: 1 })),
  ],
  games: [
    box(0, 0, 0, 140, 140, 10, "slate", { layer: 0, studs: { nx: 4, ny: 4, r: 7, h: 5 }, studColor: "slate" }),
    box(20, 20, 15, 50, 50, 24, "blue", { layer: 2 }),
    box(76, 76, 15, 44, 44, 40, "white", { layer: 2 }),
  ],
};
