// chat-message.js - Plain-text chat message DOM builder with collapse toggle

import { CHAT_COLLAPSE_CHARS } from "./config.js";

function formatTime(ts) {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
}

export function buildChatMessageNode(msg) {
  const item = document.createElement("div");
  item.className = `chat-msg chat-${msg.kind}`;

  if (msg.kind === "system") {
    const sys = document.createElement("span");
    sys.textContent = msg.text;
    item.appendChild(sys);
    return item;
  }

  const meta = document.createElement("div");
  meta.className = "chat-meta";

  if (msg.kind === "admin" || msg.kind === "ai") {
    const tag = document.createElement("span");
    tag.className = msg.kind === "admin" ? "chat-tag tag-admin" : "chat-tag tag-ai";
    tag.textContent = msg.kind === "admin" ? "Tradegod" : "AI";
    meta.appendChild(tag);
  }

  const author = document.createElement("span");
  author.className = "chat-author";
  author.textContent = msg.name;

  const time = document.createElement("span");
  time.className = "chat-time";
  time.textContent = formatTime(msg.ts);

  meta.append(author, time);
  item.appendChild(meta);

  const body = document.createElement("div");
  body.className = "chat-text";
  if (msg.text.length <= CHAT_COLLAPSE_CHARS) {
    body.textContent = msg.text;
    item.appendChild(body);
    return item;
  }

  let expanded = false;
  const collapsed = `${msg.text.slice(0, CHAT_COLLAPSE_CHARS)}...`;
  body.textContent = collapsed;

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "chat-toggle";
  toggle.textContent = "show more";
  toggle.addEventListener("click", () => {
    expanded = !expanded;
    body.textContent = expanded ? msg.text : collapsed;
    toggle.textContent = expanded ? "show less" : "show more";
  });

  item.append(body, toggle);
  return item;
}
