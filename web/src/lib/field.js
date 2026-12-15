const GRAY = [106, 112, 116];
const BLUE = [36, 110, 236];

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

function rainColumns(width, height, rand) {
  const columns = [];
  for (let x = 6; x < width; x += 20 + rand() * 18) {
    const dashes = [];
    const count = 2 + Math.floor(rand() * 3);
    for (let i = 0; i < count; i++) dashes.push({ y: rand() * height, length: 14 + rand() * 26 });
    columns.push({ x: Math.round(x), speed: 18 + rand() * 46, blue: rand() < 0.06, dashes });
  }
  return columns;
}

function riseColumns(width, rand) {
  const columns = [];
  for (let x = 4; x < width; x += 9 + rand() * 9) {
    const edge = Math.abs(x / width - 0.5) * 2;
    const reach = Math.max(0, (edge - 0.42) / 0.58);
    if (reach <= 0) continue;
    columns.push({
      x: Math.round(x),
      reach: Math.min(1, reach * (0.55 + rand() * 0.55)),
      phase: rand() * Math.PI * 2,
      speed: 0.35 + rand() * 0.6,
      node: 0.25 + rand() * 0.55,
      width: rand() < 0.3 ? 3 : 2,
    });
  }
  return columns;
}

function gridCells(width, height, rand) {
  const cells = [];
  for (let x = 10; x < width; x += 16) {
    if (rand() < 0.25) continue;
    for (let y = 8; y < height; y += 22) {
      if (rand() < 0.35) continue;
      cells.push({ x, y, phase: rand() * Math.PI * 2, blue: rand() < 0.02, len: 8 + rand() * 8 });
    }
  }
  return cells;
}

function dotCells(width, height, rand) {
  const cells = [];
  const count = Math.round(width * height / 2600);
  for (let i = 0; i < count; i++) {
    cells.push({ x: rand() * width, y: rand() * height, phase: rand() * 6.28, speed: 0.6 + rand() * 1.4, blue: rand() < 0.05, size: rand() < 0.15 ? 3 : 2 });
  }
  return cells;
}

function arcMarks(width, height, rand) {
  const marks = [];
  const reach = Math.hypot(width, height) * 1.2;
  for (let r = height * 0.3; r < reach; r += 26) {
    const count = Math.floor((r * Math.PI) / 2 / 18);
    for (let i = 0; i < count; i++) {
      if (rand() < 0.5) continue;
      marks.push({ r, a: ((i + rand() * 0.4) / count) * Math.PI / 2, len: 5 + rand() * 10, blue: rand() < 0.035, phase: rand() * 6.28 });
    }
  }
  return marks;
}

export function connectField(canvas) {
  const mode = canvas.dataset.field;
  const rand = random({ rain: 7, rise: 11, grid: 5, arc: 3 }[mode] ?? 1);
  let width = 0;
  let height = 0;
  let items = [];
  let visible = false;
  let animate = false;
  let frame = 0;
  let last = 0;
  let clock = 0;

  function resize() {
    const density = Math.min(devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    canvas.getContext("2d").setTransform(density, 0, 0, density, 0, 0);
    items = mode === "rain" ? rainColumns(width, height, rand)
      : mode === "rise" ? riseColumns(width, rand)
      : mode === "grid" ? gridCells(width, height, rand)
      : mode === "dots" ? dotCells(width, height, rand)
      : arcMarks(width, height, rand);
    draw(0);
  }

  function drawRain(ctx, delta) {
    const fade = height * 0.66;
    for (const column of items) {
      const [r, g, b] = column.blue ? BLUE : GRAY;
      for (const dash of column.dashes) {
        dash.y += column.speed * delta;
        if (dash.y > fade) dash.y = -dash.length - Math.random() * 80;
        const alpha = Math.max(0, 1 - Math.max(0, dash.y) / fade);
        if (alpha <= 0) continue;
        ctx.fillStyle = `rgba(${r},${g},${b},${(alpha * 0.9).toFixed(3)})`;
        ctx.fillRect(column.x, dash.y, 2, dash.length);
      }
    }
  }

  function drawRise(ctx) {
    for (const column of items) {
      const sway = animate ? Math.sin(clock * column.speed + column.phase) * 0.06 : 0;
      const top = height * (1 - Math.max(0.04, column.reach + sway));
      const gradient = ctx.createLinearGradient(0, height, 0, top);
      gradient.addColorStop(0, "rgba(36,110,236,.95)");
      gradient.addColorStop(1, "rgba(36,110,236,0)");
      ctx.fillStyle = gradient;
      ctx.fillRect(column.x, top, column.width, height - top);
      const nodeY = top + (height - top) * column.node;
      ctx.fillStyle = "rgba(36,110,236,.9)";
      ctx.beginPath();
      ctx.roundRect(column.x - 1.5, nodeY, column.width + 3, 18, 3);
      ctx.fill();
    }
  }

  function drawGrid(ctx) {
    for (const cell of items) {
      const wave = Math.sin(clock * 1.4 + cell.phase + cell.x * 0.004 - cell.y * 0.01);
      const alpha = Math.max(0.08, 0.2 + wave * 0.35) * (1 - (cell.y / height) * 0.55);
      const [r, g, b] = cell.blue ? BLUE : GRAY;
      ctx.fillStyle = `rgba(${r},${g},${b},${alpha.toFixed(3)})`;
      ctx.fillRect(cell.x, cell.y, 2, cell.len);
    }
  }

  function drawDots(ctx) {
    for (const cell of items) {
      const alpha = Math.max(0, Math.sin(clock * cell.speed + cell.phase)) * (1 - cell.y / height * 0.6);
      if (alpha < 0.02) continue;
      const [r, g, b] = cell.blue ? BLUE : GRAY;
      ctx.fillStyle = `rgba(${r},${g},${b},${(alpha * 0.85).toFixed(3)})`;
      ctx.fillRect(cell.x, cell.y, cell.size, cell.size);
    }
  }

  function drawArc(ctx) {
    const cx = -width * 0.06;
    const cy = height * 1.12;
    const spin = clock * 0.018;
    const base = ctx.getTransform();
    for (const mark of items) {
      const a = (mark.a + spin * (300 / mark.r)) % (Math.PI / 2);
      const x = cx + Math.cos(a) * mark.r;
      const y = cy - Math.sin(a) * mark.r;
      if (x < -20 || y < -20 || x > width + 20 || y > height + 20) continue;
      const fade = Math.min(1, (1 - y / height) * 1.6) * (0.35 + 0.65 * (1 - x / width * 0.5));
      if (fade <= 0) continue;
      const twinkle = 0.5 + Math.sin(clock * 1.6 + mark.phase) * 0.3;
      const [r, g, b] = mark.blue ? BLUE : GRAY;
      ctx.fillStyle = `rgba(${r},${g},${b},${(fade * twinkle).toFixed(3)})`;
      ctx.translate(x, y);
      ctx.rotate(-a - Math.PI / 2);
      ctx.fillRect(-mark.len / 2, -1, mark.len, 2);
      ctx.setTransform(base);
    }
  }

  function draw(delta) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, width, height);
    if (mode === "rain") drawRain(ctx, delta);
    else if (mode === "rise") drawRise(ctx);
    else if (mode === "grid") drawGrid(ctx);
    else if (mode === "dots") drawDots(ctx);
    else drawArc(ctx);
  }

  function tick(now) {
    frame = 0;
    const delta = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    clock += delta;
    draw(delta);
    if (animate && visible) frame = requestAnimationFrame(tick);
  }

  function schedule() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (animate && visible) frame = requestAnimationFrame(tick);
    else draw(0);
  }

  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(canvas);

  return function setAnimated(enabled) {
    animate = enabled;
    schedule();
  };
}
