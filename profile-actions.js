// profile-actions.js - Public player profile builder and WebSocket handler

import { buildErrorMessage } from "./messages.js";
import { computeNetWorth, findPlayerByToken } from "./players.js";
import { STOCKS } from "./rules.js";

function findPlayerByName(state, name) {
  const lower = name.toLowerCase();
  for (const player of Object.values(state.players)) {
    if (player.name.toLowerCase() === lower) {
      return player;
    }
  }
  return null;
}

export function buildProfile(state, player) {
  const holdings = {};
  for (const stock of STOCKS) {
    holdings[stock.ticker] = player.holdings?.[stock.ticker] || 0;
  }
  const rawTrades = Array.isArray(player.trades) ? player.trades : [];
  const trades = rawTrades.map((entry) => ({
    ts: entry.ts,
    side: entry.side,
    ticker: entry.ticker,
    qty: entry.qty,
    price: entry.price,
  }));
  return {
    type: "profile",
    name: player.name,
    status: player.status,
    cash: player.cash,
    worth: computeNetWorth(player, state.market.prices),
    holdings,
    trades,
  };
}

export function handleProfile(room, ws, name) {
  const token = ws.deserializeAttachment()?.token;
  if (!token || !findPlayerByToken(room.state, token)) {
    room.safeSend(ws, buildErrorMessage("Join the game first"));
    return;
  }
  const target = findPlayerByName(room.state, name);
  if (!target) {
    room.safeSend(ws, buildErrorMessage("No such player"));
    return;
  }
  room.safeSend(ws, JSON.stringify(buildProfile(room.state, target)));
}
