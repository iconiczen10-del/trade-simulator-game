// worker.js - Worker entry point, Origin check, and WebSocket routing

import { GameRoom } from "./game-room.js";

export { GameRoom };

function isOriginAllowed(origin, allowedRaw) {
  if (!origin || !allowedRaw) {
    return false;
  }
  const allowed = allowedRaw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return allowed.includes(origin);
}

export default {
  async fetch(request, env) {
    try {
      const url = new URL(request.url);
      if (url.pathname !== "/ws") {
        return new Response("Not found", { status: 404 });
      }
      if (request.method !== "GET") {
        return new Response("Method not allowed", { status: 405 });
      }

      const origin = request.headers.get("Origin");
      if (!isOriginAllowed(origin, env.ALLOWED_ORIGIN)) {
        return new Response("Forbidden", { status: 403 });
      }

      const upgrade = request.headers.get("Upgrade");
      if (!upgrade || upgrade.toLowerCase() !== "websocket") {
        return new Response("Expected WebSocket", { status: 426 });
      }

      const id = env.GAME.idFromName("global-room");
      const stub = env.GAME.get(id);
      return await stub.fetch(request);
    } catch {
      return new Response("Internal server error", { status: 500 });
    }
  },
};
