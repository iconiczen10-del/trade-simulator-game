// profile-tables.js - DOM renderers for the Profile holdings and recent trades tables

function makeCell(tag, text, className = "") {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;
  return el;
}

export function renderHoldingsTable(tbody, holdings, prices) {
  tbody.textContent = "";
  const entries = Object.entries(holdings || {}).filter(([, qty]) => qty > 0);
  if (entries.length === 0) {
    const tr = document.createElement("tr");
    const td = makeCell("td", "No shares held", "profile-empty");
    td.colSpan = 3;
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }
  for (const [ticker, qty] of entries) {
    const value = qty * (prices[ticker] || 0);
    const tr = document.createElement("tr");
    tr.append(
      makeCell("td", ticker, "profile-ticker"),
      makeCell("td", String(qty), "num"),
      makeCell("td", `$${value.toFixed(2)}`, "num")
    );
    tbody.appendChild(tr);
  }
}

export function renderTradesTable(tbody, rawTrades) {
  tbody.textContent = "";
  const trades = Array.isArray(rawTrades) ? [...rawTrades].reverse() : [];
  if (trades.length === 0) {
    const tr = document.createElement("tr");
    const td = makeCell("td", "No trades yet", "profile-empty");
    td.colSpan = 5;
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }
  for (const trade of trades) {
    const tr = document.createElement("tr");
    const time = new Date(trade.ts).toLocaleTimeString([], { hour12: false });
    tr.append(
      makeCell("td", time, "profile-time"),
      makeCell("td", trade.side.toUpperCase(), `side-${trade.side}`),
      makeCell("td", trade.ticker),
      makeCell("td", String(trade.qty), "num"),
      makeCell("td", `$${Number(trade.price).toFixed(2)}`, "num")
    );
    tbody.appendChild(tr);
  }
}
