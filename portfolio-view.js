// portfolio-view.js - Cash, net worth, profit %, holdings, and worth chart

import { drawLineChart } from "./chart.js";
import { START_CASH } from "./config.js";

export function createPortfolioView(onSelect) {
  const bannerEl = document.getElementById("eliminated-banner");
  const cashEl = document.getElementById("portfolio-cash");
  const worthEl = document.getElementById("portfolio-worth");
  const profitEl = document.getElementById("portfolio-profit");
  const holdingsEl = document.getElementById("holdings-list");
  const worthCanvas = document.getElementById("worth-chart");

  let lastCash = "";
  let lastWorth = "";
  let lastProfit = "";
  let lastProfitClass = "";
  let lastHoldingsKey = "";
  let lastWorthKey = "";
  let lastBankrupt = null;

  function drawWorth(state) {
    const last = state.worthHistory[state.worthHistory.length - 1] ?? START_CASH;
    const up = last >= START_CASH;
    drawLineChart(worthCanvas, state.worthHistory, {
      baseline: START_CASH,
      compact: true,
      color: up ? "#22c55e" : "#ef4444",
      fillTop: up ? "rgba(34, 197, 94, 0.2)" : "rgba(239, 68, 68, 0.2)",
      emptyText: "No worth history",
    });
  }

  return {
    render(state, dirty) {
      if (!dirty.portfolio && !dirty.market) return;
      const you = state.you;
      if (!you) return;

      const bankrupt = you.status === "bankrupt";
      if (bankrupt !== lastBankrupt) {
        bannerEl.hidden = !bankrupt;
        lastBankrupt = bankrupt;
      }

      const cashStr = `$${you.cash.toFixed(2)}`;
      if (cashStr !== lastCash) {
        cashEl.textContent = cashStr;
        lastCash = cashStr;
      }

      const worthStr = `$${you.worth.toFixed(2)}`;
      if (worthStr !== lastWorth) {
        worthEl.textContent = worthStr;
        lastWorth = worthStr;
      }

      const profitPct = ((you.worth - START_CASH) / START_CASH) * 100;
      const profitStr = `${profitPct >= 0 ? "+" : ""}${profitPct.toFixed(2)}%`;
      const profitClass =
        profitPct >= 0 ? "metric-value pos" : "metric-value neg";
      if (profitStr !== lastProfit) {
        profitEl.textContent = profitStr;
        lastProfit = profitStr;
      }
      if (profitClass !== lastProfitClass) {
        profitEl.className = profitClass;
        lastProfitClass = profitClass;
      }

      const entries = Object.entries(you.holdings || {}).filter(([, q]) => q > 0);
      const hKey = entries
        .map(([t, q]) => `${t}:${q}:${state.prices[t] ?? 0}`)
        .join("|");
      if (hKey !== lastHoldingsKey) {
        lastHoldingsKey = hKey;
        holdingsEl.textContent = "";
        if (entries.length === 0) {
          const note = document.createElement("div");
          note.className = "empty-note";
          note.textContent = "No open positions";
          holdingsEl.appendChild(note);
        } else {
          for (const [ticker, qty] of entries) {
            const val = qty * (state.prices[ticker] ?? 0);
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "holding-row";
            btn.addEventListener("click", () => onSelect(ticker));

            const left = document.createElement("span");
            left.textContent = `${ticker} x${qty}`;
            const right = document.createElement("span");
            right.textContent = `$${val.toFixed(2)}`;
            btn.append(left, right);
            holdingsEl.appendChild(btn);
          }
        }
      }

      const wKey = `${state.worthHistory.length}:${state.worthHistory[state.worthHistory.length - 1]}`;
      if (wKey !== lastWorthKey) {
        lastWorthKey = wKey;
        drawWorth(state);
      }
    },

    redraw: drawWorth,
  };
}
