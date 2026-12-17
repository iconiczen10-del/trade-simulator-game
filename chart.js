// chart.js - High-DPI Canvas line chart and sparkline renderer

function syncCanvasSize(canvas) {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w <= 0 || h <= 0) return null;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const bw = Math.round(w * dpr);
  const bh = Math.round(h * dpr);
  if (canvas.width !== bw || canvas.height !== bh) {
    canvas.width = bw;
    canvas.height = bh;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

function computeBounds(values, baseline) {
  let min = Infinity;
  let max = -Infinity;
  for (const v of values) {
    if (v < min) min = v;
    if (v > max) max = v;
  }
  if (typeof baseline === "number") {
    if (baseline < min) min = baseline;
    if (baseline > max) max = baseline;
  }
  if (!Number.isFinite(min)) return { min: 0, max: 100 };
  const span = max - min;
  const pad = span > 0 ? span * 0.1 : Math.max(1, max * 0.05);
  return { min: Math.max(0, min - pad), max: max + pad };
}

export function drawSparkline(canvas, values, color) {
  const sized = syncCanvasSize(canvas);
  if (!sized) return;
  const { ctx, w, h } = sized;
  ctx.clearRect(0, 0, w, h);
  if (!values || values.length < 2) return;

  const { min, max } = computeBounds(values);
  const span = max - min || 1;
  ctx.beginPath();
  for (let i = 0; i < values.length; i++) {
    const x = (i / (values.length - 1)) * (w - 2) + 1;
    const y = h - 2 - ((values[i] - min) / span) * (h - 4);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawLineChart(canvas, values, options = {}) {
  const sized = syncCanvasSize(canvas);
  if (!sized) return;
  const { ctx, w, h } = sized;
  ctx.clearRect(0, 0, w, h);

  if (!values || values.length === 0) {
    ctx.fillStyle = "#8b949e";
    ctx.font = "12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(options.emptyText || "Waiting for data...", w / 2, h / 2);
    return;
  }

  const padL = 8;
  const padR = 58;
  const padT = 12;
  const padB = 14;
  const plotW = Math.max(20, w - padL - padR);
  const plotH = Math.max(20, h - padT - padB);
  const { min, max } = computeBounds(values, options.baseline);
  const span = max - min || 1;
  const toY = (val) => padT + plotH - ((val - min) / span) * plotH;
  const toX = (idx) =>
    values.length === 1 ? padL + plotW : padL + (idx / (values.length - 1)) * plotW;

  ctx.strokeStyle = "#1d2536";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#8b949e";
  ctx.font = "11px monospace";
  ctx.textAlign = "left";

  const gridRows = options.compact ? 2 : 4;
  for (let i = 0; i <= gridRows; i++) {
    const val = min + (span * i) / gridRows;
    const y = Math.round(toY(val)) + 0.5;
    ctx.beginPath();
    ctx.moveTo(padL, y);
    ctx.lineTo(padL + plotW, y);
    ctx.stroke();
    ctx.fillText(val.toFixed(options.compact ? 0 : 2), padL + plotW + 6, y + 3);
  }

  if (typeof options.baseline === "number") {
    const by = Math.round(toY(options.baseline)) + 0.5;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "#475569";
    ctx.beginPath();
    ctx.moveTo(padL, by);
    ctx.lineTo(padL + plotW, by);
    ctx.stroke();
    ctx.restore();
  }

  const strokeColor = options.color || "#3b82f6";
  ctx.beginPath();
  values.forEach((v, i) => {
    const x = toX(i);
    const y = toY(v);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = 2;
  ctx.stroke();

  const lastX = toX(values.length - 1);
  const lastY = toY(values[values.length - 1]);
  ctx.lineTo(lastX, padT + plotH);
  ctx.lineTo(toX(0), padT + plotH);
  ctx.closePath();
  const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
  grad.addColorStop(0, options.fillTop || "rgba(59, 130, 246, 0.25)");
  grad.addColorStop(1, "rgba(59, 130, 246, 0.0)");
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(lastX, lastY, 3.5, 0, Math.PI * 2);
  ctx.fillStyle = strokeColor;
  ctx.fill();
}
