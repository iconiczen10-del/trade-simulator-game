// main-chart-view.js - Center large line chart for the selected stock

import { drawLineChart } from "./chart.js";

export function createMainChartView() {
  const tickerEl = document.getElementById("chart-ticker");
  const priceEl = document.getElementById("chart-price");
  const changeEl = document.getElementById("chart-change");
  const rangeEl = document.getElementById("chart-range");
  const canvas = document.getElementById("main-chart");

  let lastTicker = "";
  let lastPriceStr = "";
  let lastChangeStr = "";
  let lastRangeStr = "";
  let lastChartKey = "";

  function draw(state) {
    const ticker = state.selectedTicker;
    const hist = state.history[ticker] || [];
    const base = hist[0];
    const last = hist[hist.length - 1];
    const up = last === undefined || base === undefined || last >= base;
    drawLineChart(canvas, hist, {
      baseline: base,
      color: up ? "#22c55e" : "#ef4444",
      fillTop: up ? "rgba(34, 197, 94, 0.22)" : "rgba(239, 68, 68, 0.22)",
    });
  }

  return {
    render(state, dirty) {
      if (!dirty.market && !dirty.selection) return;
      const ticker = state.selectedTicker;
      if (!ticker) return;

      const hist = state.history[ticker] || [];
      const price = state.prices[ticker] ?? 0;
      const prev = state.prevPrices[ticker] ?? price;
      const base = hist[0] || price || 1;
      const pct = ((price - base) / base) * 100;

      if (ticker !== lastTicker) {
        tickerEl.textContent = ticker;
        lastTicker = ticker;
      }

      const priceStr = `$${price.toFixed(2)}`;
      if (priceStr !== lastPriceStr) {
        priceEl.textContent = priceStr;
        lastPriceStr = priceStr;
      }
      if (price !== prev && !dirty.selection) {
        priceEl.classList.remove("flash-up", "flash-down");
        void priceEl.offsetWidth;
        priceEl.classList.add(price > prev ? "flash-up" : "flash-down");
      }

      const changeStr = `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;
      if (changeStr !== lastChangeStr) {
        changeEl.textContent = changeStr;
        lastChangeStr = changeStr;
      }
      changeEl.className = pct >= 0 ? "chart-change pos" : "chart-change neg";

      let low = price;
      let high = price;
      for (const v of hist) {
        if (v < low) low = v;
        if (v > high) high = v;
      }
      const rangeStr = `H $${high.toFixed(2)} / L $${low.toFixed(2)}`;
      if (rangeStr !== lastRangeStr) {
        rangeEl.textContent = rangeStr;
        lastRangeStr = rangeStr;
      }

      const chartKey = `${ticker}:${hist.length}:${hist[hist.length - 1]}`;
      if (chartKey !== lastChartKey) {
        lastChartKey = chartKey;
        draw(state);
      }
    },

    redraw: draw,
  };
}
