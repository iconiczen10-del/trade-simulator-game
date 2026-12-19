// events-log.js - Initial state builder, event feed, and chat state trackers

import { CHAT_MAX_CLIENT, MAX_EVENTS, MAX_HISTORY } from "./config.js";

export function appendSeries(list, value, isNewTick) {
  if (isNewTick || list.length === 0) {
    list.push(value);
    if (list.length > MAX_HISTORY) list.shift();
  } else {
    list[list.length - 1] = value;
  }
}

export function resetSessionState(state, message) {
  state.joined = false;
  state.isAdmin = false;
  state.playerName = "";
  state.joinError = message;
  state.phase = "running";
  state.winner = null;
  state.you = null;
  state.worthHistory = [];
  state.board = [];
  state.tick = 0;
  state.prices = {};
  state.prevPrices = {};
  state.history = {};
  state.selectedTicker = "";
  state.events = [];
}

export function createInitialState() {
  return {
    connStatus: "connecting",
    joined: false,
    isAdmin: false,
    playerName: "",
    joinError: "",
    tick: 0,
    phase: "running",
    winner: null,
    prices: {},
    prevPrices: {},
    history: {},
    you: null,
    worthHistory: [],
    board: [],
    selectedTicker: "",
    events: [],
    chatMessages: [],
    chatResetSeq: 0,
  };
}

export function createEventsTracker(state, mark) {
  let nextEventId = 1;
  let prevBoardStatus = new Map();

  function pushEvent(text, kind = "info") {
    state.events.push({ id: nextEventId++, tick: state.tick, text, kind });
    if (state.events.length > MAX_EVENTS) {
      state.events.shift();
    }
    mark("events");
  }

  function trackBoard(nextBoard, nextPhase, winner) {
    const nextMap = new Map();
    for (const row of nextBoard) {
      nextMap.set(row.name, row.status);
      const prev = prevBoardStatus.get(row.name);
      if (prev === undefined && row.name !== state.playerName) {
        pushEvent(`${row.name} joined the exchange`, "info");
      } else if (prev === "active" && row.status === "bankrupt") {
        pushEvent(`${row.name} was eliminated`, "bad");
      }
    }
    prevBoardStatus = nextMap;
    if (nextPhase === "ended" && state.phase !== "ended") {
      const label = winner ? `Winner: ${winner}` : "No survivors";
      pushEvent(`Round ended — ${label}`, "good");
    }
  }

  function reset() {
    prevBoardStatus = new Map();
  }

  return { pushEvent, trackBoard, reset };
}

export function createChatTracker(state, mark) {
  let sysSeq = 1;

  function setChatLog(msg) {
    const list = Array.isArray(msg.messages) ? msg.messages : [];
    state.chatMessages = list.slice(-CHAT_MAX_CLIENT);
    state.chatResetSeq += 1;
    mark("chatlog");
  }

  function addChatMessage(msg) {
    state.chatMessages.push({
      id: msg.id,
      kind: msg.kind,
      name: msg.name,
      text: msg.text,
      ts: msg.ts,
    });
    if (state.chatMessages.length > CHAT_MAX_CLIENT) {
      state.chatMessages.shift();
    }
    mark("chat");
  }

  function addSystemLine(text) {
    state.chatMessages.push({
      id: `sys-${sysSeq++}`,
      kind: "system",
      name: "System",
      text,
      ts: Date.now(),
    });
    if (state.chatMessages.length > CHAT_MAX_CLIENT) {
      state.chatMessages.shift();
    }
    mark("chat");
  }

  function setAdminResult(msg) {
    if (msg.ok) {
      state.isAdmin = true;
    }
    addSystemLine(
      msg.message || (msg.ok ? "Admin access enabled" : "Admin access denied")
    );
    mark("admin", "screen");
  }

  function clear() {
    state.chatMessages = [];
    state.chatResetSeq += 1;
    mark("chatlog");
  }

  return { setChatLog, addChatMessage, addSystemLine, setAdminResult, clear };
}
