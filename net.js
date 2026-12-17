// net.js - WebSocket transport, token persistence, and backoff reconnect

import { TOKEN_KEY, WS_URL } from "./config.js";

const BASE_BACKOFF_MS = 1000;
const MAX_BACKOFF_MS = 15000;

function readToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}

function saveToken(token) {
  try { localStorage.setItem(TOKEN_KEY, token); } catch { /* ignore */ }
}

function clearToken() {
  try { localStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
}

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
      case "error":
        if (pendingRejoin) {
          pendingRejoin = false;
          clearToken();
          handlers.onReset(msg.message);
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
        handlers.onReset("Round reset. Enter your name to join the next round.");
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
    join: (name) => sendJson({ type: "join", name }),
    sendTrade: (type, ticker, qty) => sendJson({ type, ticker, qty }),
    sendChat: (text) => sendJson({ type: "chat", text }),
    sendAdmin: (password) => sendJson({ type: "admin", password }),
  };
}
