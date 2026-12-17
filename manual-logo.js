// manual-logo.js - Pure Vanilla JS SVG builders for the Trading Manual emblem and icon

const SVG_NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs = {}, text = "") {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    node.setAttribute(key, String(value));
  }
  if (text) node.textContent = text;
  return node;
}

export function createManualLogo() {
  const svg = svgEl("svg", {
    viewBox: "0 0 260 128",
    width: "220",
    height: "108",
    class: "manual-logo",
    role: "img",
    "aria-label": "Trading Manual",
  });

  const book = svgEl("g", {
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "2.6",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });

  book.appendChild(svgEl("path", { d: "M38 75 L124 85 L130 89 L136 85 L222 75" }));
  book.appendChild(svgEl("path", { d: "M46 70 L46 31 Q86 27 130 41 L130 81 Q86 71 46 70 Z" }));
  book.appendChild(svgEl("path", { d: "M214 70 L214 31 Q174 27 130 41 L130 81 Q174 71 214 70 Z" }));
  book.appendChild(svgEl("line", { x1: "130", y1: "41", x2: "130", y2: "86" }));

  const pageLines = svgEl("g", {
    stroke: "currentColor",
    "stroke-width": "1.8",
    "stroke-linecap": "round",
    opacity: "0.45",
  });
  pageLines.appendChild(svgEl("line", { x1: "58", y1: "44", x2: "88", y2: "46" }));
  pageLines.appendChild(svgEl("line", { x1: "58", y1: "53", x2: "82", y2: "55" }));
  pageLines.appendChild(svgEl("line", { x1: "58", y1: "62", x2: "74", y2: "63" }));

  const bars = svgEl("g", { fill: "currentColor", opacity: "0.28" });
  bars.appendChild(svgEl("rect", { x: "94", y: "58", width: "9", height: "12", rx: "1" }));
  bars.appendChild(svgEl("rect", { x: "109", y: "51", width: "9", height: "19", rx: "1" }));
  bars.appendChild(svgEl("rect", { x: "142", y: "48", width: "9", height: "22", rx: "1" }));
  bars.appendChild(svgEl("rect", { x: "157", y: "39", width: "9", height: "31", rx: "1" }));

  const trend = svgEl("g", {
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "3.2",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });
  trend.appendChild(svgEl("polyline", { points: "74,64 108,42 132,49 188,15" }));
  trend.appendChild(svgEl("polyline", { points: "174,14 189,14 186,29" }));

  const title = svgEl(
    "text",
    {
      x: "130",
      y: "114",
      "text-anchor": "middle",
      fill: "currentColor",
      class: "manual-logo-text",
    },
    "TRADING MANUAL"
  );

  svg.append(bars, pageLines, book, trend, title);
  return svg;
}

export function createManualIcon() {
  const svg = svgEl("svg", {
    viewBox: "0 0 20 20",
    width: "15",
    height: "15",
    class: "manual-btn-icon",
    "aria-hidden": "true",
  });

  const strokeGroup = svgEl("g", {
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.6",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  });

  strokeGroup.appendChild(svgEl("path", { d: "M2.5 5.5 L9.5 7.5 L10 8.5 L10.5 7.5 L17.5 5.5 L17.5 14.5 L10 16.5 L2.5 14.5 Z" }));
  strokeGroup.appendChild(svgEl("line", { x1: "10", y1: "8.5", x2: "10", y2: "16.5" }));
  strokeGroup.appendChild(svgEl("polyline", { points: "5,11.5 8.5,9 11.5,10 15.5,4.5" }));
  strokeGroup.appendChild(svgEl("polyline", { points: "12.8,4.5 15.5,4.5 15.5,7.2" }));

  svg.appendChild(strokeGroup);
  return svg;
}
