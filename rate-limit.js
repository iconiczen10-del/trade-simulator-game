// rate-limit.js - Per-connection sliding-window WebSocket rate limiter

import { RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS } from "./rules.js";

export function createRateLimiter() {
  const buckets = new Map();

  return {
    allow(ws) {
      const now = Date.now();
      const entry = buckets.get(ws);
      if (!entry || now - entry.windowStart >= RATE_LIMIT_WINDOW_MS) {
        buckets.set(ws, { count: 1, windowStart: now });
        return true;
      }
      entry.count += 1;
      return entry.count <= RATE_LIMIT_MAX;
    },

    clear(ws) {
      buckets.delete(ws);
    },
  };
}
