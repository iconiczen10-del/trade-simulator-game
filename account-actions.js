// account-actions.js - WebSocket handlers for join, login, and logout

import {
  clearLoginFailures,
  dummyVerify,
  hashPassword,
  isLoginLocked,
  recordLoginFailure,
  verifyPassword,
} from "./account.js";
import {
  buildChatLogMessage,
  buildErrorMessage,
  buildHistoryMessage,
  buildJoinedMessage,
  buildLoggedOutMessage,
  buildStateMessage,
} from "./messages.js";
import { findPlayerByName, isNameBlocked } from "./kick-actions.js";
import { buildBoard, joinPlayer } from "./players.js";
import { MAX_PLAYERS } from "./rules.js";

const WRONG_CREDENTIALS = "Wrong name or password";
const ROUND_ENDED = "Round has ended, please wait for reset";
const BLOCKED_NAME = "That name is blocked for this round";

function sendJoinedPrelude(room, ws, player) {
  room.safeSend(ws, buildJoinedMessage(player.token, player.name));
  room.safeSend(ws, buildHistoryMessage(room.state.market));
  room.safeSend(ws, buildChatLogMessage(room.chatLog.getMessages()));
}

export async function handleJoin(room, ws, name, password) {
  if (ws.deserializeAttachment()?.token) {
    room.safeSend(ws, buildErrorMessage("Already joined"));
    return;
  }
  if (room.state.phase !== "running") {
    room.safeSend(ws, buildErrorMessage(ROUND_ENDED));
    return;
  }
  if (isNameBlocked(room.state, name)) {
    room.safeSend(ws, buildErrorMessage(BLOCKED_NAME));
    return;
  }
  if (Object.keys(room.state.players).length >= MAX_PLAYERS) {
    room.safeSend(ws, buildErrorMessage("Room is full"));
    return;
  }
  if (findPlayerByName(room.state, name)) {
    room.safeSend(
      ws,
      buildErrorMessage("Name is already taken, use login to resume")
    );
    return;
  }

  const { salt, hash } = await hashPassword(password);
  if (ws.deserializeAttachment()?.token) {
    room.safeSend(ws, buildErrorMessage("Already joined"));
    return;
  }
  if (isNameBlocked(room.state, name)) return room.safeSend(ws, buildErrorMessage(BLOCKED_NAME));
  const res = joinPlayer(room.state, name, salt, hash);
  if (!res.ok) {
    room.safeSend(ws, buildErrorMessage(res.error));
    return;
  }

  ws.serializeAttachment({ token: res.player.token });
  await room.ctx.storage.put("gameState", room.state);
  sendJoinedPrelude(room, ws, res.player);
  room.broadcastState();
  await room.ensureAlarm();
}

export async function handleLogin(room, ws, name, password) {
  if (ws.deserializeAttachment()?.token) {
    room.safeSend(ws, buildErrorMessage("Already joined"));
    return;
  }
  if (room.state.phase !== "running") {
    room.safeSend(ws, buildErrorMessage(ROUND_ENDED));
    return;
  }
  if (isNameBlocked(room.state, name)) {
    room.safeSend(ws, buildErrorMessage(BLOCKED_NAME));
    return;
  }

  const lower = name.toLowerCase();
  if (isLoginLocked(lower)) {
    room.safeSend(
      ws,
      buildErrorMessage("Too many failed attempts; try again later")
    );
    return;
  }

  const player = findPlayerByName(room.state, name);
  if (!player) {
    await dummyVerify(password);
    recordLoginFailure(lower);
    room.safeSend(ws, buildErrorMessage(WRONG_CREDENTIALS));
    return;
  }

  const matched = await verifyPassword(password, player.salt, player.hash);
  if (!matched) {
    recordLoginFailure(lower);
    room.safeSend(ws, buildErrorMessage(WRONG_CREDENTIALS));
    return;
  }

  if (ws.deserializeAttachment()?.token) {
    room.safeSend(ws, buildErrorMessage("Already joined"));
    return;
  }
  if (room.state.phase !== "running") {
    room.safeSend(ws, buildErrorMessage(ROUND_ENDED));
    return;
  }
  if (isNameBlocked(room.state, name)) return room.safeSend(ws, buildErrorMessage(BLOCKED_NAME));
  if (room.state.players[player.token] !== player) {
    room.safeSend(ws, buildErrorMessage(WRONG_CREDENTIALS));
    return;
  }

  clearLoginFailures(lower);
  room.closeDuplicateSockets(player.token, ws);
  ws.serializeAttachment({ token: player.token });
  sendJoinedPrelude(room, ws, player);
  const board = buildBoard(room.state);
  room.safeSend(ws, buildStateMessage(room.state, player, board));
  await room.ensureAlarm();
}

export function handleLogout(room, ws) {
  ws.serializeAttachment(null);
  room.safeSend(ws, buildLoggedOutMessage());
}
