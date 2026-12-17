// admin.js - Constant-time admin password verification with brute-force lockout

import { ADMIN_LOCK_MS, ADMIN_MAX_FAILS } from "./rules.js";

const LOCK_KEY = "adminLock";

async function constantTimeEqual(a, b) {
  const enc = new TextEncoder();
  const [da, db] = await Promise.all([
    crypto.subtle.digest("SHA-256", enc.encode(a)),
    crypto.subtle.digest("SHA-256", enc.encode(b)),
  ]);
  const va = new Uint8Array(da);
  const vb = new Uint8Array(db);
  let diff = 0;
  for (let i = 0; i < va.length; i += 1) {
    diff |= va[i] ^ vb[i];
  }
  return diff === 0;
}

export function createAdminGuard(storage) {
  let lockState = { fails: 0, lockedUntil: 0 };

  async function load() {
    const saved = await storage.get(LOCK_KEY);
    if (
      saved &&
      typeof saved === "object" &&
      typeof saved.fails === "number" &&
      typeof saved.lockedUntil === "number"
    ) {
      lockState = { fails: saved.fails, lockedUntil: saved.lockedUntil };
    }
  }

  async function verify(password, expected) {
    if (typeof expected !== "string" || expected.length === 0) {
      return { ok: false, message: "Admin access is disabled" };
    }

    const now = Date.now();
    if (lockState.lockedUntil > now) {
      return { ok: false, message: "Too many failed attempts; try again later" };
    }
    if (lockState.lockedUntil > 0) {
      lockState = { fails: 0, lockedUntil: 0 };
    }

    const matched =
      typeof password === "string" &&
      password.length > 0 &&
      (await constantTimeEqual(password, expected));

    if (matched) {
      if (lockState.fails > 0 || lockState.lockedUntil > 0) {
        lockState = { fails: 0, lockedUntil: 0 };
        await storage.put(LOCK_KEY, lockState);
      }
      return { ok: true, message: "Admin access enabled" };
    }

    lockState.fails += 1;
    if (lockState.fails >= ADMIN_MAX_FAILS) {
      lockState.lockedUntil = now + ADMIN_LOCK_MS;
      await storage.put(LOCK_KEY, lockState);
      return { ok: false, message: "Too many failed attempts; locked for 60s" };
    }
    await storage.put(LOCK_KEY, lockState);
    return { ok: false, message: "Invalid admin password" };
  }

  return { load, verify };
}
