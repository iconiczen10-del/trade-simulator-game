// players.js - Player lifecycle, trading, net worth, and round state

import { createInitialMarket } from "./market.js";
import { recordTrade } from "./trade-log.js";
import {
  BANKRUPT_THRESHOLD,
  MAX_PLAYERS,
  MIN_PLAYERS_TO_END,
  START_CASH,
  STOCKS,
} from "./rules.js";

function generateToken() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function emptyHoldings() {
  const holdings = {};
  for (const stock of STOCKS) {
    holdings[stock.ticker] = 0;
  }
  return holdings;
}

export function createGameState() {
  return {
    market: createInitialMarket(),
    players: {},
    phase: "running",
    winner: null,
    resetAt: null,
    blockedNames: [],
  };
}

export function computeNetWorth(player, prices) {
  let cents = Math.round(player.cash * 100);
  for (const stock of STOCKS) {
    const qty = player.holdings[stock.ticker] || 0;
    if (qty > 0) {
      cents += qty * Math.round(prices[stock.ticker] * 100);
    }
  }
  return cents / 100;
}

export function joinPlayer(state, name, salt, hash) {
  if (state.phase !== "running") {
    return { ok: false, error: "Round has ended, please wait for reset" };
  }
  const existing = Object.values(state.players);
  if (existing.length >= MAX_PLAYERS) {
    return { ok: false, error: "Room is full" };
  }
  const lower = name.toLowerCase();
  if (existing.some((p) => p.name.toLowerCase() === lower)) {
    return { ok: false, error: "Name is already taken, use login to resume" };
  }
  const token = generateToken();
  const player = {
    token,
    name,
    salt,
    hash,
    cash: START_CASH,
    holdings: emptyHoldings(),
    trades: [],
    status: "active",
  };
  state.players[token] = player;
  return { ok: true, player };
}

export function findPlayerByToken(state, token) {
  if (!Object.prototype.hasOwnProperty.call(state.players, token)) {
    return null;
  }
  return state.players[token];
}

export function executeTrade(state, player, side, ticker, qty) {
  if (state.phase !== "running") {
    return { ok: false, error: "Round has ended" };
  }
  if (player.status !== "active") {
    return { ok: false, error: "Eliminated players cannot trade" };
  }
  const price = state.market.prices[ticker];
  const priceCents = Math.round(price * 100);
  const cashCents = Math.round(player.cash * 100);
  const totalCents = priceCents * qty;

  if (side === "buy") {
    if (cashCents < totalCents) {
      return { ok: false, error: "Insufficient cash" };
    }
    player.cash = (cashCents - totalCents) / 100;
    player.holdings[ticker] = (player.holdings[ticker] || 0) + qty;
    recordTrade(player, "buy", ticker, qty, price);
    return { ok: true };
  }

  const owned = player.holdings[ticker] || 0;
  if (owned < qty) {
    return { ok: false, error: "Insufficient shares" };
  }
  player.cash = (cashCents + totalCents) / 100;
  player.holdings[ticker] = owned - qty;
  recordTrade(player, "sell", ticker, qty, price);
  return { ok: true };
}

export function evaluateRound(state) {
  const all = Object.values(state.players);
  const prices = state.market.prices;
  const active = [];

  for (const player of all) {
    if (player.status === "active") {
      const worth = computeNetWorth(player, prices);
      if (worth < BANKRUPT_THRESHOLD) {
        player.status = "bankrupt";
      } else {
        active.push(player);
      }
    }
  }

  if (all.length >= MIN_PLAYERS_TO_END && active.length <= 1) {
    return {
      ended: true,
      winner: active.length === 1 ? active[0].name : null,
    };
  }
  return { ended: false, winner: null };
}

export function buildBoard(state) {
  const prices = state.market.prices;
  return Object.values(state.players)
    .map((player) => ({
      name: player.name,
      worth: computeNetWorth(player, prices),
      status: player.status,
    }))
    .sort((a, b) => b.worth - a.worth);
}
