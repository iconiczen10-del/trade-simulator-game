// room-actions.js - WebSocket command handlers for GameRoom (continuation of game-room.js)

import {
  buildErrorMessage,
  buildHistoryMessage,
  buildJoinedMessage,
  buildStateMessage,
} from "./messages.js";
import {
  buildBoard,
  executeTrade,
  findPlayerByToken,
  joinPlayer,
} from "./players.js";

export async function handleJoin(room, ws, name) {
  if (ws.deserializeAttachment()?.token) {
    room.safeSend(ws, buildErrorMessage("Already joined"));
    return;
  }
  const res = joinPlayer(room.state, name);
  if (!res.ok) {
    room.safeSend(ws, buildErrorMessage(res.error));
    return;
  }
  ws.serializeAttachment({ token: res.player.token });
  await room.ctx.storage.put("gameState", room.state);
  room.safeSend(ws, buildJoinedMessage(res.player.token, res.player.name));
  room.safeSend(ws, buildHistoryMessage(room.state.market));
  room.broadcastState();
  await room.ensureAlarm();
}

export async function handleRejoin(room, ws, token) {
  const player = findPlayerByToken(room.state, token);
  if (!player) {
    room.safeSend(ws, buildErrorMessage("Session not found"));
    return;
  }
  room.closeDuplicateSockets(player.token, ws);
  ws.serializeAttachment({ token: player.token });
  room.safeSend(ws, buildJoinedMessage(player.token, player.name));
  room.safeSend(ws, buildHistoryMessage(room.state.market));
  const board = buildBoard(room.state);
  room.safeSend(ws, buildStateMessage(room.state, player, board));
  await room.ensureAlarm();
}

export async function handleTrade(room, ws, side, ticker, qty) {
  const token = ws.deserializeAttachment()?.token;
  const player = token ? findPlayerByToken(room.state, token) : null;
  if (!player) {
    room.safeSend(ws, buildErrorMessage("Join the game first"));
    return;
  }
  const trade = executeTrade(room.state, player, side, ticker, qty);
  if (!trade.ok) {
    room.safeSend(ws, buildErrorMessage(trade.error));
    return;
  }
  await room.ctx.storage.put("gameState", room.state);
  const board = buildBoard(room.state);
  room.safeSend(ws, buildStateMessage(room.state, player, board));
}
