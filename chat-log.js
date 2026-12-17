// chat-log.js - Persistent in-memory world chat log with size and count caps

import { CHAT_KEEP, CHAT_STORE_MAX_CHARS } from "./rules.js";

const CHAT_KEY = "chatLog";
const VALID_KINDS = new Set(["player", "admin", "ai"]);

export function createChatLog(storage) {
  let messages = [];
  let nextId = 1;
  let totalChars = 0;

  function trim() {
    while (
      messages.length > 0 &&
      (messages.length > CHAT_KEEP || totalChars > CHAT_STORE_MAX_CHARS)
    ) {
      const removed = messages.shift();
      totalChars -= removed.text.length;
    }
  }

  async function load() {
    const saved = await storage.get(CHAT_KEY);
    if (!Array.isArray(saved)) {
      return;
    }
    messages = [];
    totalChars = 0;
    let maxId = 0;
    for (const item of saved) {
      if (
        item &&
        typeof item === "object" &&
        typeof item.id === "number" &&
        VALID_KINDS.has(item.kind) &&
        typeof item.name === "string" &&
        typeof item.text === "string" &&
        typeof item.ts === "number"
      ) {
        messages.push(item);
        totalChars += item.text.length;
        if (item.id > maxId) {
          maxId = item.id;
        }
      }
    }
    nextId = maxId + 1;
    trim();
  }

  async function append(kind, name, text) {
    const safeKind = VALID_KINDS.has(kind) ? kind : "player";
    const entry = {
      id: nextId++,
      kind: safeKind,
      name,
      text,
      ts: Date.now(),
    };
    messages.push(entry);
    totalChars += text.length;
    trim();
    await storage.put(CHAT_KEY, messages);
    return entry;
  }

  async function clear() {
    messages = [];
    totalChars = 0;
    await storage.put(CHAT_KEY, messages);
  }

  return {
    load,
    append,
    clear,
    getMessages: () => [...messages],
  };
}
