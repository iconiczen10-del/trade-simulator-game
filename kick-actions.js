// kick-actions.js - Admin kick handler and blocked-name check

import { buildErrorMessage } from "./messages.js";
import { findPlayerByToken } from "./players.js";

export function findPlayerByName(state, name) {
  const lower = name.toLowerCase();
  for (const player of Object.values(state.players)) {
    if (player.name.toLowerCase() === lower) {
      return player;
    }
  }
  return null;
}

export function isNameBlocked(state, name) {
  if (!Array.isArray(state.blockedNames)) return false;
  return state.blockedNames.includes(name.toLowerCase());
}

export async function handleKick(room, ws, name) {
  const att = ws.deserializeAttachment();
  const caller = att?.token ? findPlayerByToken(room.state, att.token) : null;
  if (!caller || att.admin !== true) {
    room.safeSend(ws, buildErrorMessage("Not allowed"));
    return;
  }

  const target = findPlayerByName(room.state, name);
  if (!target) {
    room.safeSend(ws, buildErrorMessage("No such player"));
    return;
  }
  if (target.token === caller.token) {
    room.safeSend(ws, buildErrorMessage("You cannot kick yourself"));
    return;
  }

  const targetToken = target.token;
  const targetName = target.name;
  const lower = targetName.toLowerCase();

  delete room.state.players[targetToken];
  if (!Array.isArray(room.state.blockedNames)) {
    room.state.blockedNames = [];
  }
  if (!room.state.blockedNames.includes(lower)) {
    room.state.blockedNames.push(lower);
  }
  await room.ctx.storage.put("gameState", room.state);

  const kickedPayload = JSON.stringify({
    type: "kicked",
    message: "You were removed by tradegod",
  });
  const noticePayload = JSON.stringify({
    type: "notice",
    text: `${targetName} was removed by tradegod`,
  });

  for (const sock of room.ctx.getWebSockets()) {
    const sockToken = sock.deserializeAttachment()?.token;
    if (sockToken === targetToken) {
      sock.serializeAttachment(null);
      room.safeSend(sock, kickedPayload);
      room.safeClose(sock, 1000, "Removed by tradegod");
    } else if (sockToken && findPlayerByToken(room.state, sockToken)) {
      room.safeSend(sock, noticePayload);
    }
  }

  room.broadcastState();
}
