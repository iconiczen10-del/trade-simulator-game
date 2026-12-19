// messages.js - Incoming message validation and outgoing payload builders

import { parseAuthMessage } from "./auth-parse.js";
import { parseTargetMessage } from "./target-parse.js";
import { computeNetWorth } from "./players.js";
import {
  MAX_MESSAGE_BYTES,
  MAX_QTY,
  STOCK_MAP,
  TOKEN_PATTERN,
} from "./rules.js";

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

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
  if (data.type !== "chat" && data.type !== "admin" && raw.length > 1024) {
    return fail("Message too large");
  }

  if (data.type === "join" || data.type === "login") {
    return parseAuthMessage(data);
  }
  if (data.type === "logout") {
    return { ok: true, msg: { type: "logout" } };
  }
  if (data.type === "profile" || data.type === "kick") {
    return parseTargetMessage(data);
  }

  if (data.type === "rejoin") {
    if (typeof data.token !== "string" || !TOKEN_PATTERN.test(data.token)) {
      return fail("Invalid session token");
    }
    return { ok: true, msg: { type: "rejoin", token: data.token } };
  }

  if (data.type === "buy" || data.type === "sell") {
    if (!hasTicker(data.ticker)) return fail("Unknown ticker");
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

  if (data.type === "chat") {
    if (typeof data.text !== "string") return fail("Chat text is required");
    const text = data.text.replace(CONTROL_CHARS, "").trim();
    if (!text) return fail("Chat message cannot be empty");
    return { ok: true, msg: { type: "chat", text } };
  }

  if (data.type === "admin") {
    if (typeof data.password !== "string" || data.password.length > 256) {
      return fail("Invalid admin request");
    }
    return { ok: true, msg: { type: "admin", password: data.password } };
  }

  return fail("Unknown message type");
}

export function buildJoinedMessage(token, name) {
  return JSON.stringify({ type: "joined", token, name });
}

export function buildLoggedOutMessage() {
  return JSON.stringify({ type: "loggedout" });
}

export function buildHistoryMessage(market) {
  return JSON.stringify({
    type: "history",
    prices: market.history,
    tick: market.tick,
  });
}

export function buildChatLogMessage(messages) {
  return JSON.stringify({ type: "chatlog", messages });
}

export function buildChatMessage(entry) {
  return JSON.stringify({
    type: "chat",
    id: entry.id,
    kind: entry.kind,
    name: entry.name,
    text: entry.text,
    ts: entry.ts,
  });
}

export function buildAdminMessage(ok, message) {
  return JSON.stringify({ type: "admin", ok, message });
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
