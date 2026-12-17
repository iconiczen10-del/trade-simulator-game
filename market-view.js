// market-view.js - Left stock watchlist with live prices, % change, and sparklines

import { drawSparkline } from "./chart.js";

function triggerFlash(el, dir) {
  el.classList.remove("flash-up", "flash-down");
  void el.offsetWidth;
  el.classList.add(dir > 0 ? "flash-up" : "flash-down");
}

export function createMarketView(listEl, onSelect) {
  const rows = new Map();

  function createRow(ticker) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "market-row";
    btn.dataset.ticker = ticker;
    btn.addEventListener("click", () => onSelect(ticker));

    const nameEl = document.createElement("span");
    nameEl.className = "market-ticker";
    nameEl.textContent = ticker;

    const priceEl = document.createElement("span");
    priceEl.className = "market-price";

    const chgEl = document.createElement("span");
    chgEl.className = "market-chg";

    const canvas = document.createElement("canvas");
    canvas.className = "spark-canvas";

    btn.append(nameEl, priceEl, chgEl, canvas);
    listEl.appendChild(btn);

    const entry = {
      btn,
      priceEl,
      chgEl,
      canvas,
      lastPriceStr: "",
      lastChgStr: "",
      lastChgClass: "",
      lastHistKey: "",
    };
    rows.set(ticker, entry);
    return entry;
  }

  return {
    render(state, dirty) {
      if (!dirty.market && !dirty.selection) return;
      const tickers = Object.keys(state.prices);
      if (tickers.length === 0) return;

      for (const ticker of tickers) {
        const entry = rows.get(ticker) || createRow(ticker);
        const isSelected = state.selectedTicker === ticker;
        entry.btn.classList.toggle("selected", isSelected);

        if (!dirty.market) continue;

        const price = state.prices[ticker] ?? 0;
        const prev = state.prevPrices[ticker] ?? price;
        const hist = state.history[ticker] || [price];
        const base = hist[0] || price || 1;
        const pct = ((price - base) / base) * 100;

        const priceStr = `$${price.toFixed(2)}`;
        if (priceStr !== entry.lastPriceStr) {
          entry.priceEl.textContent = priceStr;
          entry.lastPriceStr = priceStr;
        }
        if (price !== prev) {
          triggerFlash(entry.btn, price - prev);
        }

        const chgStr = `${pct >= 0 ? "+" : ""}${pct.toFixed(2)}%`;
        const chgClass = pct >= 0 ? "market-chg pos" : "market-chg neg";
        if (chgStr !== entry.lastChgStr) {
          entry.chgEl.textContent = chgStr;
          entry.lastChgStr = chgStr;
        }
        if (chgClass !== entry.lastChgClass) {
          entry.chgEl.className = chgClass;
          entry.lastChgClass = chgClass;
        }

        const histKey = `${hist.length}:${hist[hist.length - 1]}`;
        if (histKey !== entry.lastHistKey) {
          entry.lastHistKey = histKey;
          drawSparkline(entry.canvas, hist, pct >= 0 ? "#22c55e" : "#ef4444");
        }
      }
    },

    redrawAll(state) {
      for (const [ticker, entry] of rows) {
        const hist = state.history[ticker] || [];
        const base = hist[0] || 1;
        const last = hist[hist.length - 1] ?? base;
        drawSparkline(entry.canvas, hist, last >= base ? "#22c55e" : "#ef4444");
      }
    },
  };
}
