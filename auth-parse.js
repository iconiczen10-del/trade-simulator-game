// auth-parse.js - Incoming join and login credential validation

import { NAME_PATTERN, PASSWORD_MAX, PASSWORD_MIN } from "./rules.js";

export function parseAuthMessage(data) {
  if (typeof data.name !== "string") {
    return { ok: false, error: "Name is required" };
  }
  const name = data.name.trim();
  if (!NAME_PATTERN.test(name) || !/[A-Za-z0-9]/.test(name)) {
    return { ok: false, error: "Name must be 3-16 letters, digits, or spaces" };
  }
  if (
    typeof data.password !== "string" ||
    data.password.length < PASSWORD_MIN ||
    data.password.length > PASSWORD_MAX
  ) {
    return {
      ok: false,
      error: `Password must be ${PASSWORD_MIN}-${PASSWORD_MAX} characters`,
    };
  }
  return {
    ok: true,
    msg: { type: data.type, name, password: data.password },
  };
}
