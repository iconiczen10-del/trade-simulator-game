// chat-actions.js - WebSocket handlers for world chat and admin authentication

import {
  buildAdminMessage,
  buildChatMessage,
  buildErrorMessage,
} from "./messages.js";
import { findPlayerByToken } from "./players.js";
import {
  CHAT_COOLDOWN_MS,
  CHAT_MAX_ADMIN,
  CHAT_MAX_PLAYER,
} from "./rules.js";

const lastChatAt = new Map();

export function clearChatCooldowns() {
  lastChatAt.clear();
}

export async function handleChat(room, ws, text) {
  const att = ws.deserializeAttachment();
  const player = att?.token ? findPlayerByToken(room.state, att.token) : null;
  if (!player) {
    room.safeSend(ws, buildErrorMessage("Join the game first"));
    return;
  }

  const isAdmin = att?.admin === true;
  const maxLen = isAdmin ? CHAT_MAX_ADMIN : CHAT_MAX_PLAYER;
  if (text.length > maxLen) {
    room.safeSend(
      ws,
      buildErrorMessage(`Chat message exceeds ${maxLen} characters`)
    );
    return;
  }

  if (!isAdmin) {
    const now = Date.now();
    const prev = lastChatAt.get(player.token) || 0;
    if (now - prev < CHAT_COOLDOWN_MS) {
      room.safeSend(
        ws,
        buildErrorMessage("Wait before sending another message")
      );
      return;
    }
    lastChatAt.set(player.token, now);
  }

  const kind = isAdmin ? "admin" : "player";
  const entry = await room.chatLog.append(kind, player.name, text);
  const payload = buildChatMessage(entry);

  for (const sock of room.ctx.getWebSockets()) {
    const sockToken = sock.deserializeAttachment()?.token;
    if (sockToken && findPlayerByToken(room.state, sockToken)) {
      room.safeSend(sock, payload);
    }
  }
}

export async function handleAdmin(room, ws, password) {
  const att = ws.deserializeAttachment();
  const player = att?.token ? findPlayerByToken(room.state, att.token) : null;
  if (!player) {
    room.safeSend(ws, buildAdminMessage(false, "Join the game first"));
    return;
  }

  if (att.admin === true) {
    room.safeSend(ws, buildAdminMessage(true, "Already authenticated as admin"));
    return;
  }

  const res = await room.adminGuard.verify(password, room.env?.ADMIN_PASSWORD);
  if (!res.ok) {
    room.safeSend(ws, buildAdminMessage(false, res.message));
    return;
  }

  ws.serializeAttachment({ token: att.token, admin: true });
  room.safeSend(ws, buildAdminMessage(true, res.message));
}
