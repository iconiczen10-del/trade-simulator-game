// events-log.js - Initial state builder and event feed tracker for store.js

import { MAX_EVENTS } from "./config.js";

export function createInitialState() {
  return {
    connStatus: "connecting",
    joined: false,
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
