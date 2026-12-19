// game-room.js - Durable Object game room managing WebSockets and tick alarms

import { DurableObject } from "cloudflare:workers";
import { createAdminGuard } from "./admin.js";
import { handleAdmin, handleChat } from "./chat-actions.js";
import { createChatLog } from "./chat-log.js";
import { stepMarket } from "./market.js";
import {
  buildErrorMessage,
  buildStateMessage,
  parseClientMessage,
} from "./messages.js";
import {
  buildBoard,
  evaluateRound,
  findPlayerByToken,
} from "./players.js";
import { createRateLimiter } from "./rate-limit.js";
import { handleJoin, handleLogin, handleLogout } from "./account-actions.js";
import { handleKick } from "./kick-actions.js";
import { handleProfile } from "./profile-actions.js";
import { handleRejoin, handleTrade, initRoom, resetRoom } from "./room-actions.js";
import { RESET_DELAY_MS, TICK_MS } from "./rules.js";

export class GameRoom extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.limiter = createRateLimiter();
    this.chatLog = createChatLog(this.ctx.storage);
    this.adminGuard = createAdminGuard(this.ctx.storage);
    this.state = null;
    this.ctx.blockConcurrencyWhile(() => initRoom(this));
  }

  safeSend(ws, payload) {
    try {
      ws.send(payload);
    } catch {
      this.limiter.clear(ws);
    }
  }

  safeClose(ws, code, reason) {
    this.limiter.clear(ws);
    try {
      ws.close(code, reason);
    } catch {
      // Socket already closed
    }
  }

  async ensureAlarm() {
    if ((await this.ctx.storage.getAlarm()) === null) {
      await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
    }
  }

  closeDuplicateSockets(token, activeWs) {
    for (const sock of this.ctx.getWebSockets()) {
      if (sock !== activeWs && sock.deserializeAttachment()?.token === token) {
        this.safeClose(sock, 1000, "Session resumed elsewhere");
      }
    }
  }

  broadcastState() {
    const board = buildBoard(this.state);
    for (const ws of this.ctx.getWebSockets()) {
      const token = ws.deserializeAttachment()?.token;
      const player = token ? findPlayerByToken(this.state, token) : null;
      if (player) {
        this.safeSend(ws, buildStateMessage(this.state, player, board));
      }
    }
  }

  async fetch(request) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") {
      return new Response("Expected WebSocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    await this.ensureAlarm();
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (!this.limiter.allow(ws)) {
      this.safeSend(ws, buildErrorMessage("Rate limit exceeded"));
      this.safeClose(ws, 1008, "Rate limit exceeded");
      return;
    }
    const parsed = parseClientMessage(message);
    if (!parsed.ok) {
      this.safeSend(ws, buildErrorMessage(parsed.error));
      return;
    }
    const { msg } = parsed;
    if (msg.type === "join") return handleJoin(this, ws, msg.name, msg.password);
    if (msg.type === "login") return handleLogin(this, ws, msg.name, msg.password);
    if (msg.type === "logout") return handleLogout(this, ws);
    if (msg.type === "rejoin") return handleRejoin(this, ws, msg.token);
    if (msg.type === "chat") return handleChat(this, ws, msg.text);
    if (msg.type === "admin") return handleAdmin(this, ws, msg.password);
    if (msg.type === "profile") return handleProfile(this, ws, msg.name);
    if (msg.type === "kick") return handleKick(this, ws, msg.name);
    return handleTrade(this, ws, msg.type, msg.ticker, msg.qty);
  }

  webSocketClose(ws) {
    this.limiter.clear(ws);
  }

  webSocketError(ws) {
    this.limiter.clear(ws);
  }

  async alarm() {
    try {
      if (this.state.phase === "ended") {
        if (Date.now() >= (this.state.resetAt || 0)) {
          await resetRoom(this);
          return;
        }
        await this.ctx.storage.setAlarm(this.state.resetAt);
        return;
      }

      this.state.market = stepMarket(this.state.market);
      const outcome = evaluateRound(this.state);
      if (outcome.ended) {
        this.state.phase = "ended";
        this.state.winner = outcome.winner;
        this.state.resetAt = Date.now() + RESET_DELAY_MS;
      }
      await this.ctx.storage.put("gameState", this.state);
      this.broadcastState();

      if (this.state.phase === "ended") {
        await this.ctx.storage.setAlarm(this.state.resetAt);
      } else if (this.ctx.getWebSockets().length > 0) {
        await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
      }
    } catch {
      await this.ctx.storage.setAlarm(Date.now() + TICK_MS);
    }
  }
}
