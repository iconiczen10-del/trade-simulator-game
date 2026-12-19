// target-parse.js - Incoming profile and kick player-name validation

import { NAME_PATTERN } from "./rules.js";

export function parseTargetMessage(data) {
  if (typeof data.name !== "string") {
    return { ok: false, error: "Name is required" };
  }
  const name = data.name.trim();
  if (!NAME_PATTERN.test(name) || !/[A-Za-z0-9]/.test(name)) {
    return { ok: false, error: "Name must be 3-16 letters, digits, or spaces" };
  }
  return { ok: true, msg: { type: data.type, name } };
}
