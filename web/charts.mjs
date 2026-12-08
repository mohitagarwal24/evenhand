const chartPalettes = {
  probability: {
    axes: "#dbe1ff",
    grid: "#8faaff39",
    marker: "#e3fc8e",
  },
  loss: {
    axes: "#515569",
    grid: "#d7dbe6",
    marker: "#283dc8",
  },
};

export function drawChart(canvas, { theme, xRange, yRange, xTicks, yTicks, lines, activeX, trace = 1 }) {
  const { width, height } = canvas.getBoundingClientRect();
  if (width < 80 || height < 80) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  ctx.scale(canvas.width / width, canvas.height / height);

  const palette = chartPalettes[theme];
  const left = theme === "probability" ? 38 : 46;
  const right = width - 13;
  const top = 12;
  const bottom = height - 25;
  const toX = (value) => left + (value - xRange[0]) / (xRange[1] - xRange[0]) * (right - left);
  const toY = (value) => bottom - (value - yRange[0]) / (yRange[1] - yRange[0]) * (bottom - top);

  ctx.lineWidth = 1;
  ctx.strokeStyle = palette.grid;
  ctx.fillStyle = palette.axes;
  ctx.font = '11px "IBM Plex Mono", monospace';
  ctx.textBaseline = "middle";
  ctx.textAlign = "right";

  for (const [value, label] of yTicks) {
    const y = toY(value);
    segment(ctx, left, y, right, y);
    ctx.fillText(label, left - 7, y);
  }

  ctx.textAlign = "center";
  for (const [value, label] of xTicks) {
    const x = toX(value);
    segment(ctx, x, top, x, bottom);
    ctx.fillText(label, x, bottom + 15);
  }

  const active = toX(activeX);
  ctx.strokeStyle = palette.axes;
  ctx.setLineDash([3, 4]);
  segment(ctx, active, top, active, bottom);
  ctx.setLineDash([]);

  if (theme === "probability") {
    drawReserveStems(ctx, lines[0].points, toX, toY, activeX, bottom);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(left - 5, top - 5, right - left + 10, bottom - top + 10);
  ctx.clip();

  ctx.save();
  if (trace < 1) {
    ctx.beginPath();
    ctx.rect(left - 5, top - 5, (right - left) * trace + 5, bottom - top + 10);
    ctx.clip();
  }
  for (const line of lines) {
    ctx.beginPath();
    ctx.strokeStyle = line.color;
    ctx.lineWidth = 2.25;
    ctx.setLineDash(line.dashes ?? []);
    for (const [i, [x, y]] of line.points.entries()) {
      if (i === 0) ctx.moveTo(toX(x), toY(y));
      else ctx.lineTo(toX(x), toY(y));
    }
    ctx.stroke();
  }
  ctx.restore();

  ctx.setLineDash([]);
  for (const line of lines) {
    ctx.fillStyle = theme === "probability" ? palette.marker : line.color;
    ctx.beginPath();
    ctx.arc(active, toY(line.selected), 4.1, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawReserveStems(ctx, points, toX, toY, activeX, baseline) {
  // These marks sample the same market curve as the price line.
  ctx.lineWidth = 1;
  const count = points.length - 1;
  const plotWidth = toX(points[count][0]) - toX(points[0][0]);
  const step = Math.max(1, Math.ceil(count * 13 / plotWidth));
  for (let i = step; i < count; i += step) {
    const [coordinate, probability] = points[i];
    const x = toX(coordinate);
    const y = toY(probability);
    ctx.strokeStyle = coordinate <= activeX ? "#8da7ff65" : "#647cb947";
    segment(ctx, x, y, x, baseline);
    ctx.fillStyle = coordinate <= activeX ? "#9cb3ff" : "#748cc9";
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }
}

function segment(ctx, startX, startY, endX, endY) {
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(endX, endY);
  ctx.stroke();
}
