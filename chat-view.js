// chat-view.js - World chat panel with smart scroll, counter, and /admin login

import { createAdminCommands } from "./admin-commands.js";
import { buildChatMessageNode } from "./chat-message.js";
import { CHAT_MAX_ADMIN, CHAT_MAX_PLAYER } from "./config.js";

export function createChatView(store, net) {
  const adminCommands = createAdminCommands(store, net);
  const listEl = document.getElementById("chat-messages");
  const formEl = document.getElementById("chat-form");
  const inputEl = document.getElementById("chat-input");
  const sendBtn = document.getElementById("chat-send");
  const countEl = document.getElementById("chat-count");

  let renderedCount = 0;
  let lastResetSeq = -1;
  let lastLimit = CHAT_MAX_PLAYER;

  function syncCounter() {
    countEl.textContent = `${inputEl.value.length}/${lastLimit}`;
  }

  inputEl.addEventListener("input", syncCounter);

  formEl.addEventListener("submit", (event) => {
    event.preventDefault();
    const state = store.getState();
    if (!state.joined || state.connStatus !== "live") return;

    const raw = inputEl.value;
    const adminMatch = raw.trim().match(/^\/admin(?:\s+(.*))?$/);
    if (adminMatch) {
      net.sendAdmin(adminMatch[1] || "");
      inputEl.value = "";
      syncCounter();
      return;
    }
    if (adminCommands.handleChatCommand(raw)) {
      inputEl.value = "";
      syncCounter();
      return;
    }

    const cleaned = raw.replace(/[\u0000-\u001F\u007F]/g, "").trim();
    if (!cleaned) return;
    if (cleaned.length > lastLimit) {
      store.addChatSystem(`Message exceeds ${lastLimit} characters`);
      return;
    }
    if (net.sendChat(cleaned)) {
      inputEl.value = "";
      syncCounter();
    }
  });

  function renderMessages(state, forceReset) {
    const nearBottom =
      listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight < 28;
    if (forceReset || state.chatMessages.length < renderedCount) {
      listEl.textContent = "";
      renderedCount = 0;
    }
    const msgs = state.chatMessages;
    for (let i = renderedCount; i < msgs.length; i += 1) {
      listEl.appendChild(buildChatMessageNode(msgs[i]));
    }
    renderedCount = msgs.length;
    if (nearBottom || forceReset) {
      listEl.scrollTop = listEl.scrollHeight;
    }
  }

  return {
    render(state, dirty) {
      if (dirty.status || dirty.screen || dirty.admin) {
        const disabled = !state.joined || state.connStatus !== "live";
        inputEl.disabled = disabled;
        sendBtn.disabled = disabled;
        const limit = state.isAdmin ? CHAT_MAX_ADMIN : CHAT_MAX_PLAYER;
        if (limit !== lastLimit) {
          lastLimit = limit;
          inputEl.maxLength = limit;
          syncCounter();
        }
      }
      if (dirty.chatlog || state.chatResetSeq !== lastResetSeq) {
        lastResetSeq = state.chatResetSeq;
        renderMessages(state, true);
      } else if (dirty.chat) {
        renderMessages(state, false);
      }
    },
  };
}
