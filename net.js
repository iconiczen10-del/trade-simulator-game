// net.js - WebSocket transport, token persistence, and backoff reconnect

import { WS_URL } from "./config.js";
import { clearToken, readToken, saveToken } from "./session-token.js";

const BASE_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 15000;

export function createNet(handlers) {
  let socket = null;
  let attempt = 0;
  let reconnectTimer = null;
  let pendingRejoin = false;

  function sendJson(payload) {
    if (!socket || socket.readyState !== WebSocket.OPEN) {
      return false;
    }
    socket.send(JSON.stringify(payload));
    return true;
  }

  function scheduleReconnect() {
    if (reconnectTimer !== null) return;
    const delay = Math.min(
      MAX_BACKOFF_MS,
      BASE_BACKOFF_MS * Math.pow(2, attempt)
    );
    attempt += 1;
    handlers.onStatus("reconnecting");
    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      connect();
    }, delay);
  }

  function handleMessage(raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return;
    }
    if (!msg || typeof msg !== "object") return;

    switch (msg.type) {
      case "joined":
        pendingRejoin = false;
        saveToken(msg.token);
        handlers.onJoined(msg);
        break;
      case "loggedout":
        pendingRejoin = false;
        clearToken();
        handlers.onReset("");
        break;
      case "history":
        handlers.onHistory(msg);
        break;
      case "state":
        handlers.onState(msg);
        break;
      case "chat":
        handlers.onChat(msg);
        break;
      case "chatlog":
        handlers.onChatLog(msg);
        break;
      case "admin":
        handlers.onAdmin(msg);
        break;
      case "profile":
        handlers.onProfile(msg);
        break;
      case "notice":
        handlers.onNotice(msg);
        break;
      case "kicked":
        pendingRejoin = false;
        clearToken();
        handlers.onKicked(msg);
        break;
      case "error":
        if (pendingRejoin) {
          pendingRejoin = false;
          clearToken();
          handlers.onReset(msg.message || "Session expired. Please log in again.");
          return;
        }
        handlers.onError(msg.message || "Request rejected");
        break;
    }
  }

  function connect() {
    if (socket && socket.readyState <= WebSocket.OPEN) return;
    handlers.onStatus(attempt > 0 ? "reconnecting" : "connecting");
    socket = new WebSocket(WS_URL);

    socket.addEventListener("open", () => {
      attempt = 0;
      handlers.onStatus("live");
      const token = readToken();
      if (token) {
        pendingRejoin = true;
        sendJson({ type: "rejoin", token });
      }
    });

    socket.addEventListener("message", (event) => {
      if (typeof event.data === "string") handleMessage(event.data);
    });

    socket.addEventListener("close", (event) => {
      socket = null;
      pendingRejoin = false;
      if (event.code === 1000 && event.reason === "Round reset") {
        clearToken();
        attempt = 0;
        handlers.onReset("Round reset. Create a player or log in to play.");
        connect();
        return;
      }
      scheduleReconnect();
    });

    socket.addEventListener("error", () => {
      if (socket && socket.readyState === WebSocket.OPEN) socket.close();
    });
  }

  return {
    connect,
    hasToken: () => Boolean(readToken()),
    clearToken,
    join: (name, password) => sendJson({ type: "join", name, password }),
    login: (name, password) => sendJson({ type: "login", name, password }),
    logout: () => { pendingRejoin = false; clearToken(); return sendJson({ type: "logout" }); },
    sendTrade: (type, ticker, qty) => sendJson({ type, ticker, qty }),
    sendChat: (text) => sendJson({ type: "chat", text }),
    sendAdmin: (password) => sendJson({ type: "admin", password }),
    requestProfile: (name) => sendJson({ type: "profile", name }),
    sendKick: (name) => sendJson({ type: "kick", name }),
  };
}
