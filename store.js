// store.js - Central client state with requestAnimationFrame batched updates

import { MAX_HISTORY } from "./config.js";
import {
  createChatTracker,
  createEventsTracker,
  createInitialState,
  resetSessionState,
} from "./events-log.js";

export function createStore() {
  const listeners = new Set();
  let dirty = {};
  let rafId = 0;
  const state = createInitialState();

  function flush() {
    rafId = 0;
    const flags = dirty;
    dirty = {};
    for (const fn of listeners) {
      fn(state, flags);
    }
  }

  function mark(...keys) {
    for (const k of keys) dirty[k] = true;
    if (!rafId) rafId = requestAnimationFrame(flush);
  }

  function appendSeries(list, value, isNewTick) {
    if (isNewTick || list.length === 0) {
      list.push(value);
      if (list.length > MAX_HISTORY) list.shift();
    } else {
      list[list.length - 1] = value;
    }
  }

  const events = createEventsTracker(state, mark);
  const chat = createChatTracker(state, mark);

  return {
    getState: () => state,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    addEvent: events.pushEvent,
    setChatLog: chat.setChatLog,
    addChatMessage: chat.addChatMessage,
    addChatSystem: chat.addSystemLine,
    setAdminResult: chat.setAdminResult,

    setStatus(status) {
      if (state.connStatus === status) return;
      if (status !== "live" && state.isAdmin) {
        state.isAdmin = false;
        mark("admin", "screen");
      }
      if (status === "live" && state.connStatus === "reconnecting") {
        events.pushEvent("Connection restored", "good");
      } else if (status === "reconnecting" && state.joined) {
        events.pushEvent("Connection lost, reconnecting...", "bad");
      }
      state.connStatus = status;
      mark("status");
    },

    setJoined(msg) {
      const wasJoined = state.joined;
      state.joined = true;
      state.isAdmin = false;
      state.playerName = msg.name;
      state.joinError = "";
      events.pushEvent(
        wasJoined ? `Reconnected as ${msg.name}` : `Joined as ${msg.name}`,
        "good"
      );
      mark("screen", "status", "admin");
    },

    setHistory(msg) {
      state.tick = msg.tick;
      state.history = {};
      state.prices = {};
      state.prevPrices = {};
      const tickers = Object.keys(msg.prices || {});
      for (const t of tickers) {
        const list = msg.prices[t].slice(-MAX_HISTORY);
        state.history[t] = list;
        const last = list[list.length - 1] ?? 0;
        state.prices[t] = last;
        state.prevPrices[t] = last;
      }
      if (!state.selectedTicker || !state.history[state.selectedTicker]) {
        state.selectedTicker = tickers[0] || "";
      }
      mark("market", "selection", "portfolio");
    },

    setState(msg) {
      const isNewTick = msg.tick > state.tick;
      events.trackBoard(msg.board || [], msg.phase, msg.winner);
      state.prevPrices = { ...state.prices };
      state.prices = msg.prices || {};
      for (const [t, price] of Object.entries(state.prices)) {
        const list = state.history[t] || (state.history[t] = []);
        appendSeries(list, price, isNewTick);
      }
      if (!state.selectedTicker) {
        state.selectedTicker = Object.keys(state.prices)[0] || "";
      }
      if (msg.you) {
        appendSeries(state.worthHistory, msg.you.worth, isNewTick);
      }
      state.tick = msg.tick;
      state.phase = msg.phase;
      state.winner = msg.winner;
      state.you = msg.you;
      state.board = msg.board || [];
      mark("market", "selection", "portfolio", "board", "status", "screen");
    },

    recordError(message) {
      if (!state.joined) {
        state.joinError = message;
        mark("screen");
      }
      events.pushEvent(`Error: ${message}`, "bad");
    },

    selectTicker(ticker) {
      if (!ticker || state.selectedTicker === ticker) return;
      state.selectedTicker = ticker;
      mark("selection", "market");
    },

    resetSession(message = "") {
      resetSessionState(state, message);
      events.reset();
      chat.clear();
      mark("screen", "status", "board", "portfolio", "admin");
    },
  };
}
