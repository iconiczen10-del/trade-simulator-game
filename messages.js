// messages.js - Incoming message validation and outgoing payload builders

import { computeNetWorth } from "./players.js";
import {
  MAX_MESSAGE_BYTES,
  MAX_QTY,
  NAME_PATTERN,
  STOCK_MAP,
  TOKEN_PATTERN,
} from "./rules.js";

function fail(error) {
  return { ok: false, error };
}

function hasTicker(ticker) {
  return (
    typeof ticker === "string" &&
    Object.prototype.hasOwnProperty.call(STOCK_MAP, ticker)
  );
}

export function parseClientMessage(raw) {
  if (typeof raw !== "string" || raw.length > MAX_MESSAGE_BYTES) {
    return fail("Invalid message format");
  }
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return fail("Invalid JSON");
  }
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return fail("Invalid message payload");
  }

  if (data.type === "join") {
    if (typeof data.name !== "string") {
      return fail("Name is required");
    }
    const name = data.name.trim();
    if (!NAME_PATTERN.test(name) || !/[A-Za-z0-9]/.test(name)) {
      return fail("Name must be 3-16 letters, digits, or spaces");
    }
    return { ok: true, msg: { type: "join", name } };
  }

  if (data.type === "rejoin") {
    if (typeof data.token !== "string" || !TOKEN_PATTERN.test(data.token)) {
      return fail("Invalid session token");
    }
    return { ok: true, msg: { type: "rejoin", token: data.token } };
  }

  if (data.type === "buy" || data.type === "sell") {
    if (!hasTicker(data.ticker)) {
      return fail("Unknown ticker");
    }
    if (
      typeof data.qty !== "number" ||
      !Number.isInteger(data.qty) ||
      data.qty < 1 ||
      data.qty > MAX_QTY
    ) {
      return fail("Quantity must be an integer from 1 to 1,000,000");
    }
    return {
      ok: true,
      msg: { type: data.type, ticker: data.ticker, qty: data.qty },
    };
  }

  return fail("Unknown message type");
}

export function buildJoinedMessage(token, name) {
  return JSON.stringify({ type: "joined", token, name });
}

export function buildHistoryMessage(market) {
  return JSON.stringify({
    type: "history",
    prices: market.history,
    tick: market.tick,
  });
}

export function buildStateMessage(state, player, board) {
  return JSON.stringify({
    type: "state",
    tick: state.market.tick,
    phase: state.phase,
    prices: state.market.prices,
    you: {
      cash: player.cash,
      holdings: player.holdings,
      worth: computeNetWorth(player, state.market.prices),
      status: player.status,
    },
    board,
    winner: state.winner,
  });
}

export function buildErrorMessage(message) {
  return JSON.stringify({ type: "error", message });
}
