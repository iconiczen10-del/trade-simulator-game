// commands.js - Interactive command line with history and Tab ticker autocomplete

const VERBS = ["buy", "sell", "select", "help"];

export function createCommandLine(store, net) {
  const form = document.getElementById("cli-form");
  const input = document.getElementById("cli-input");
  const history = [];
  let historyIdx = 0;

  function findTicker(raw, prices) {
    const upper = raw.toUpperCase();
    return Object.prototype.hasOwnProperty.call(prices, upper) ? upper : "";
  }

  function runCommand(raw) {
    const line = raw.trim();
    if (!line) return;
    history.push(line);
    historyIdx = history.length;

    const parts = line.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const state = store.getState();

    if (cmd === "help") {
      store.addEvent(
        "Commands: buy TICKER QTY | sell TICKER QTY | select TICKER | help",
        "info"
      );
      return;
    }

    if (cmd === "select" || cmd === "sel") {
      const ticker = findTicker(parts[1] || "", state.prices);
      if (!ticker) {
        store.addEvent("Usage: select TICKER", "bad");
        return;
      }
      store.selectTicker(ticker);
      store.addEvent(`Selected ${ticker}`, "info");
      return;
    }

    if (cmd === "buy" || cmd === "sell") {
      if (state.connStatus !== "live" || !state.joined) {
        store.addEvent("Not connected to exchange", "bad");
        return;
      }
      if (state.phase !== "running" || state.you?.status !== "active") {
        store.addEvent("Trading is disabled", "bad");
        return;
      }
      const ticker = findTicker(parts[1] || "", state.prices);
      const qty = Number(parts[2]);
      if (!ticker || !Number.isInteger(qty) || qty < 1 || qty > 1000000) {
        store.addEvent(`Usage: ${cmd} TICKER QTY (1-1000000)`, "bad");
        return;
      }
      store.selectTicker(ticker);
      if (net.sendTrade(cmd, ticker, qty)) {
        const price = state.prices[ticker] ?? 0;
        const verb = cmd === "buy" ? "Bought" : "Sold";
        store.addEvent(`${verb} ${qty} ${ticker} @ $${price.toFixed(2)}`, "info");
      }
      return;
    }

    store.addEvent(`Unknown command: ${cmd}. Type "help".`, "bad");
  }

  function handleTab() {
    const val = input.value;
    const parts = val.trimStart().split(/\s+/);
    const hasTrailingSpace = /\s$/.test(val);

    if (parts.length === 1 && !hasTrailingSpace) {
      const prefix = parts[0].toLowerCase();
      const match = VERBS.find((v) => v.startsWith(prefix));
      if (match) input.value = `${match} `;
      return;
    }

    const prefix = hasTrailingSpace ? "" : (parts[1] || "").toUpperCase();
    const tickers = Object.keys(store.getState().prices);
    const match = tickers.find((t) => t.startsWith(prefix));
    if (match) {
      input.value = `${parts[0].toLowerCase()} ${match} `;
    }
  }

  input.addEventListener("keydown", (event) => {
    if (event.key === "ArrowUp") {
      event.preventDefault();
      if (historyIdx > 0) {
        historyIdx -= 1;
        input.value = history[historyIdx];
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (historyIdx < history.length - 1) {
        historyIdx += 1;
        input.value = history[historyIdx];
      } else {
        historyIdx = history.length;
        input.value = "";
      }
    } else if (event.key === "Tab") {
      event.preventDefault();
      handleTab();
    }
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    runCommand(input.value);
    input.value = "";
  });

  return {
    render(state, dirty) {
      if (dirty.status || dirty.screen) {
        input.disabled = !state.joined;
      }
    },
  };
}
