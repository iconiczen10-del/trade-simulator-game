// trade-log.js - Per-player capped trade history recording

import { TRADE_HISTORY_KEEP } from "./rules.js";

export function recordTrade(player, side, ticker, qty, price) {
  if (!Array.isArray(player.trades)) {
    player.trades = [];
  }
  player.trades.push({
    ts: Date.now(),
    side,
    ticker,
    qty,
    price,
  });
  if (player.trades.length > TRADE_HISTORY_KEEP) {
    player.trades.splice(0, player.trades.length - TRADE_HISTORY_KEEP);
  }
}
