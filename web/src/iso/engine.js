const C = Math.cos(Math.PI / 6);
const S = 0.5;
const INK = "#0b0c0c";

export const palettes = {
  blue: { top: "#2f74f0", left: "#1f5ad0", right: "#1747a6" },
  pillar: { top: "#f4f4ee", left: "#2563dc", right: "#1747a6" },
  white: { top: "#f7f7f1", left: "#dddcd3", right: "#c2c2b9" },
  paper: { top: "#f4f3ec", left: "#2563dc", right: "#1747a6" },
  black: { top: "#2c2d2d", left: "#171818", right: "#0c0d0d" },
  gray: { top: "#9aa1a8", left: "#7a8189", right: "#60666d" },
  slate: { top: "#5d646b", left: "#454b51", right: "#33383d" },
};

const rgbCache = new Map();
function rgb(hex) {
  if (!rgbCache.has(hex)) {
    const n = parseInt(hex.slice(1), 16);
    rgbCache.set(hex, [n >> 16, (n >> 8) & 255, n & 255]);
  }
  return rgbCache.get(hex);
}

export function mixColor(a, b, t) {
  const [x, y] = [rgb(a), rgb(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}

export function faces(color) {
  return typeof color === "string" ? palettes[color] : color;
}

export function project(x, y, z) {
  return [(x - y) * C, (x + y) * S - z];
}

function ellipse(cx, cy, z, r, from = 0, to = Math.PI * 2, steps = 40) {
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = from + (to - from) * i / steps;
    pts.push(project(cx + r * Math.cos(t), cy + r * Math.sin(t), z));
  }
  return pts;
}

function poly(pts, fill, alpha, extra = {}) {
  return { pts, fill, stroke: INK, alpha, close: true, ...extra };
}

function strokeOnly(pts, alpha, extra = {}) {
  return { pts, fill: null, stroke: INK, alpha, close: true, ...extra };
}

function boxOps(e, out) {
  const { x, y, z, w, d, h } = e;
  const a = e.opacity ?? 1;
  const ghost = e.ghost ?? 0;
  const c = faces(e.color);
  const top = [project(x, y, z + h), project(x + w, y, z + h), project(x + w, y + d, z + h), project(x, y + d, z + h)];
  const left = [project(x, y + d, z + h), project(x + w, y + d, z + h), project(x + w, y + d, z), project(x, y + d, z)];
  const right = [project(x + w, y, z + h), project(x + w, y + d, z + h), project(x + w, y + d, z), project(x + w, y, z)];
  const solid = a * (1 - ghost);
  if (solid > 0.005) {
    if (h > 0.05) {
      out.push(poly(left, c.left, solid));
      out.push(poly(right, c.right, solid));
    }
    out.push(poly(top, c.top, solid));
    if (e.lines && (e.lineOp ?? 1) > 0.01) lineOps(e, solid * (e.lineOp ?? 1), out);
    if (e.slot) {
      const sw = Math.min(w, d) * 0.5;
      const sx = x + w / 2 - sw / 2;
      const sy = y + d / 2 - 2.5;
      out.push(poly([project(sx, sy, z + h), project(sx + sw, sy, z + h), project(sx + sw, sy + 5, z + h), project(sx, sy + 5, z + h)], INK, solid));
    }
  }
  if (ghost > 0.005 && a > 0.005) {
    const g = a * ghost;
    const outline = [project(x, y, z + h), project(x + w, y, z + h), project(x + w, y, z), project(x + w, y + d, z), project(x, y + d, z), project(x, y + d, z + h)];
    out.push({ pts: outline, fill: "#ffffff", fillAlpha: 0.45, stroke: INK, alpha: g, close: true, dash: [4, 3] });
    out.push({ pts: [project(x, y + d, z + h), project(x + w, y + d, z + h), project(x + w, y, z + h)], fill: null, stroke: INK, alpha: g, dash: [4, 3] });
    out.push({ pts: [project(x + w, y + d, z + h), project(x + w, y + d, z)], fill: null, stroke: INK, alpha: g, dash: [4, 3] });
  }
  if (e.studs && (e.studOp ?? 1) > 0.01) {
    const { nx, ny, r, h: sh } = e.studs;
    const list = [];
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        list.push({ x: x + (i + 0.5) * w / nx, y: y + (j + 0.5) * d / ny });
      }
    }
    list.sort((p, q) => p.x + p.y - (q.x + q.y));
    for (const p of list) cylOps({ x: p.x, y: p.y, z: z + h, r, h: sh * (e.studOp ?? 1), color: e.studColor ?? e.color, opacity: a * (e.studOp ?? 1) }, out);
  }
}

function lineOps(e, alpha, out) {
  const { x, y, z, w, d, h } = e;
  const { n = 5, x0 = 0.12, x1 = 0.88, y0 = 0.18, y1 = 0.82 } = e.lines;
  for (let i = 0; i < n; i++) {
    const ly = y + d * (y0 + (y1 - y0) * (n === 1 ? 0.5 : i / (n - 1)));
    const end = x + w * (x0 + (x1 - x0) * (i % 3 === 2 ? 0.6 : 1));
    out.push({ pts: [project(x + w * x0, ly, z + h), project(end, ly, z + h)], fill: null, stroke: INK, alpha: alpha * 0.55, width: 1.1 });
  }
}

function cylOps(e, out) {
  const { x, y, z, r, h } = e;
  const a = e.opacity ?? 1;
  const ghost = e.ghost ?? 0;
  const c = faces(e.color);
  const solid = a * (1 - ghost);
  const topRing = ellipse(x, y, z + h, r);
  if (h > 0.05) {
    const front = (zz) => ellipse(x, y, zz, r, -Math.PI / 4, Math.PI * 3 / 4);
    const frontBottom = front(z);
    const frontTop = front(z + h).reverse();
    const half = Math.floor(frontBottom.length / 2);
    const rightHalf = [...frontBottom.slice(0, half + 1), ...frontTop.slice(frontTop.length - half - 1)];
    const leftHalf = [...frontBottom.slice(half), ...frontTop.slice(0, frontTop.length - half)];
    if (solid > 0.005) {
      out.push(poly(rightHalf, c.right, solid, { stroke: null }));
      out.push(poly(leftHalf, c.left, solid, { stroke: null }));
      out.push(strokeOnly([...frontBottom, ...frontTop], solid));
    }
    if (ghost > 0.005 && a > 0.005) {
      out.push({ pts: [...frontBottom, ...frontTop], fill: "#ffffff", fillAlpha: 0.45, stroke: INK, alpha: a * ghost, close: true, dash: [4, 3] });
    }
  }
  if (solid > 0.005) out.push(poly(topRing, c.top, solid));
  if (ghost > 0.005 && a > 0.005) out.push({ pts: topRing, fill: null, stroke: INK, alpha: a * ghost, close: true, dash: [4, 3] });
  if (e.mark === "x" && a > 0.01) {
    const k = r * 0.5;
    out.push({ pts: [project(x - k, y - k, z + h), project(x + k, y + k, z + h)], fill: null, stroke: INK, alpha: a, width: 1.6 });
    out.push({ pts: [project(x + k, y - k, z + h), project(x - k, y + k, z + h)], fill: null, stroke: INK, alpha: a, width: 1.6 });
  }
}

function planeOps(e, out) {
  const { x, y, z, w, d } = e;
  const pts = [project(x, y, z), project(x + w, y, z), project(x + w, y + d, z), project(x, y + d, z)];
  out.push({ pts, fill: null, stroke: INK, alpha: e.opacity ?? 1, close: true, dash: e.dashed ? [4, 3] : null, width: 1 });
}

function lineOpsRaw(e, out) {
  out.push({ pts: e.pts.map(([x, y, z]) => project(x, y, z)), fill: null, stroke: e.stroke ?? INK, alpha: e.opacity ?? 1, dash: e.dashed ? [3, 3] : null, width: e.width ?? 1 });
}

function footprint(e) {
  if (e.type === "line") {
    const xs = e.pts.map((p) => p[0]);
    const ys = e.pts.map((p) => p[1]);
    const zs = e.pts.map((p) => p[2]);
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), Math.min(...zs)];
  }
  if (e.type === "cyl") return [e.x - e.r, e.y - e.r, e.x + e.r, e.y + e.r, e.z];
  return [e.x, e.y, e.x + (e.w ?? 0), e.y + (e.d ?? 0), e.z ?? 0];
}

function compare(p, q) {
  if (p.layer !== q.layer) return p.layer - q.layer;
  const [a, b] = [p.f, q.f];
  const xs = a[2] <= b[0] + 0.01 ? -1 : b[2] <= a[0] + 0.01 ? 1 : 0;
  const ys = a[3] <= b[1] + 0.01 ? -1 : b[3] <= a[1] + 0.01 ? 1 : 0;
  const centers = a[0] + a[2] + a[1] + a[3] - (b[0] + b[2] + b[1] + b[3]);
  if (xs && ys && xs !== ys) return centers;
  if (xs || ys) return xs || ys;
  return a[4] - b[4] || centers;
}

function expand(e) {
  if (e.type !== "studs") return [e];
  const { x, y, z, w, d, nx, ny, r, h, skip } = e;
  const out = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      const cx = x + (i + 0.5) * w / nx;
      const cy = y + (j + 0.5) * d / ny;
      if (skip && cx > skip[0] && cx < skip[0] + skip[2] && cy > skip[1] && cy < skip[1] + skip[3]) continue;
      out.push({ type: "cyl", x: cx, y: cy, z, r, h, color: e.color, opacity: e.opacity, layer: e.layer });
    }
  }
  return out;
}

export function sceneOps(elements) {
  const list = elements
    .filter((e) => (e.opacity ?? 1) > 0.005)
    .flatMap(expand)
    .map((e) => ({ e, layer: e.layer ?? 0, f: footprint(e) }));
  const sorted = [];
  for (const item of list) {
    let i = sorted.length;
    while (i > 0 && compare(sorted[i - 1], item) > 0) i--;
    sorted.splice(i, 0, item);
  }
  const out = [];
  for (const { e } of sorted) {
    if (e.type === "box") boxOps(e, out);
    else if (e.type === "cyl") cylOps(e, out);
    else if (e.type === "plane") planeOps(e, out);
    else if (e.type === "line") lineOpsRaw(e, out);
  }
  return out;
}

export function bounds(ops, into = [Infinity, Infinity, -Infinity, -Infinity]) {
  for (const op of ops) {
    for (const [x, y] of op.pts) {
      if (x < into[0]) into[0] = x;
      if (y < into[1]) into[1] = y;
      if (x > into[2]) into[2] = x;
      if (y > into[3]) into[3] = y;
    }
  }
  return into;
}

export function drawOps(ctx, ops, scale) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  for (const op of ops) {
    ctx.beginPath();
    op.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (op.close) ctx.closePath();
    if (op.fill) {
      ctx.globalAlpha = op.fillAlpha != null ? op.fillAlpha * op.alpha : op.alpha;
      ctx.fillStyle = op.fill;
      ctx.fill();
    }
    if (op.stroke) {
      ctx.globalAlpha = op.alpha;
      ctx.strokeStyle = op.stroke;
      ctx.lineWidth = (op.width ?? 1.25) / scale;
      ctx.setLineDash(op.dash ? op.dash.map((v) => v / scale) : []);
      ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  ctx.setLineDash([]);
}

export function opsToSVG(ops, box, pad = 16) {
  const [x0, y0, x1, y1] = box;
  const f = (v) => +v.toFixed(1);
  const body = ops.map((op) => {
    const d = "M" + op.pts.map(([x, y]) => `${f(x - x0 + pad)} ${f(y - y0 + pad)}`).join("L") + (op.close ? "Z" : "");
    const fill = op.fill ? `fill="${op.fill}"${op.fillAlpha != null ? ` fill-opacity="${f(op.fillAlpha * op.alpha)}"` : op.alpha < 1 ? ` fill-opacity="${f(op.alpha)}"` : ""}` : 'fill="none"';
    const stroke = op.stroke
      ? ` stroke="${op.stroke}" stroke-width="${op.width ?? 1.25}"${op.alpha < 1 ? ` stroke-opacity="${f(op.alpha)}"` : ""}${op.dash ? ` stroke-dasharray="${op.dash.join(" ")}"` : ""}`
      : "";
    return `<path d="${d}" ${fill}${stroke}/>`;
  }).join("");
  const w = f(x1 - x0 + pad * 2);
  const h = f(y1 - y0 + pad * 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" stroke-linejoin="round" stroke-linecap="round">${body}</svg>`;
}
