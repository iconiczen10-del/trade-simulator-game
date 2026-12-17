// trade-view.js - Quantity input and Buy/Sell buttons for selected stock

export function createTradeView(store, net) {
  const tickerEl = document.getElementById("trade-ticker");
  const priceEl = document.getElementById("trade-price");
  const qtyInput = document.getElementById("trade-qty");
  const buyBtn = document.getElementById("buy-btn");
  const sellBtn = document.getElementById("sell-btn");

  let lastTicker = "";
  let lastPrice = "";

  function parseQty() {
    const raw = qtyInput.value.trim();
    if (!/^\d+$/.test(raw)) return 0;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 1 && n <= 1000000 ? n : 0;
  }

  function updateButtons(state) {
    const ticker = state.selectedTicker;
    const price = state.prices[ticker] ?? 0;
    const you = state.you;
    const qty = parseQty();
    const active =
      state.connStatus === "live" &&
      state.joined &&
      state.phase === "running" &&
      you?.status === "active" &&
      Boolean(ticker) &&
      qty > 0;

    const canBuy = active && price > 0 && you.cash + 1e-9 >= price * qty;
    const owned = you?.holdings?.[ticker] || 0;
    const canSell = active && owned >= qty;

    qtyInput.disabled = !state.joined || state.phase !== "running" || you?.status !== "active";
    buyBtn.disabled = !canBuy;
    sellBtn.disabled = !canSell;
  }

  function submit(side) {
    const state = store.getState();
    const ticker = state.selectedTicker;
    const qty = parseQty();
    if (!ticker || !qty) return;
    if (net.sendTrade(side, ticker, qty)) {
      const price = state.prices[ticker] ?? 0;
      const verb = side === "buy" ? "Bought" : "Sold";
      store.addEvent(`${verb} ${qty} ${ticker} @ $${price.toFixed(2)}`, "info");
    }
  }

  buyBtn.addEventListener("click", () => submit("buy"));
  sellBtn.addEventListener("click", () => submit("sell"));
  qtyInput.addEventListener("input", () => updateButtons(store.getState()));

  return {
    render(state, dirty) {
      if (!dirty.market && !dirty.selection && !dirty.portfolio && !dirty.status && !dirty.screen) {
        return;
      }
      const ticker = state.selectedTicker || "--";
      const price = state.prices[ticker] ?? 0;
      if (ticker !== lastTicker) {
        tickerEl.textContent = ticker;
        lastTicker = ticker;
      }
      const priceStr = `$${price.toFixed(2)}`;
      if (priceStr !== lastPrice) {
        priceEl.textContent = priceStr;
        lastPrice = priceStr;
      }
      updateButtons(state);
    },
  };
}
