import { bounds, drawOps, faces, mixColor, sceneOps } from "./engine.js";

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp = (v) => Math.min(1, Math.max(0, v));

function mixFaces(a, b, t) {
  const [p, q] = [faces(a), faces(b)];
  if (p === q || t <= 0) return p;
  if (t >= 1) return q;
  return { top: mixColor(p.top, q.top, t), left: mixColor(p.left, q.left, t), right: mixColor(p.right, q.right, t) };
}

const defaults = { opacity: 1, ghost: 0, lineOp: 1, studOp: 1 };

function mix(a, b, t) {
  const out = {};
  for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const p = key in a ? a[key] : defaults[key];
    const q = key in b ? b[key] : defaults[key];
    if (key === "color" || key === "studColor") out[key] = mixFaces(p, q ?? p, t);
    else if (typeof p === "number" && typeof q === "number") out[key] = p + (q - p) * t;
    else if (key === "pts" && Array.isArray(q)) out[key] = p.map((pt, i) => pt.map((v, j) => v + (q[i][j] - v) * t));
    else out[key] = t < 0.5 || q === undefined ? p : q;
  }
  return out;
}

/**
 * A track lists one element across states. `base` holds shared props, `states[i]`
 * overrides them for state i, and `win[k]` is the [start, end] fraction of the
 * k → k+1 transition in which the element moves.
 */
export function resolveScene(tracks, s) {
  const last = tracks[0].states.length - 1;
  const k = Math.min(Math.floor(s), last - 1);
  const u = s - k;
  return tracks.map((track) => {
    const from = { ...track.base, ...track.states[k] };
    const to = { ...track.base, ...track.states[k + 1] };
    const [a, b] = track.win?.[k] ?? [0, 1];
    return mix(from, to, ease(clamp((u - a) / (b - a))));
  });
}

export function sceneBounds(tracks) {
  const last = tracks[0].states.length - 1;
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  for (let s = 0; s <= last; s += 0.125) bounds(sceneOps(resolveScene(tracks, s)), box);
  return box;
}

export function connectMorph(canvas, tracks, { pad = 0.08 } = {}) {
  const box = sceneBounds(tracks);
  let state = 0;
  let size = [0, 0];
  let frame = 0;

  function draw() {
    frame = 0;
    const ctx = canvas.getContext("2d");
    const [w, h] = size;
    if (!w || !h) return;
    const density = Math.min(devicePixelRatio || 1, 2);
    const [bw, bh] = [box[2] - box[0], box[3] - box[1]];
    const scale = Math.min(w / bw, h / bh) * (1 - pad * 2);
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-(box[0] + bw / 2), -(box[1] + bh / 2));
    drawOps(ctx, sceneOps(resolveScene(tracks, state)), scale);
  }

  function resize() {
    const density = Math.min(devicePixelRatio || 1, 2);
    size = [canvas.clientWidth, canvas.clientHeight];
    canvas.width = Math.round(size[0] * density);
    canvas.height = Math.round(size[1] * density);
    draw();
  }

  new ResizeObserver(resize).observe(canvas);
  return {
    set(value) {
      if (value === state) return;
      state = value;
      if (!frame) frame = requestAnimationFrame(draw);
    },
    get count() {
      return tracks[0].states.length;
    },
  };
}
