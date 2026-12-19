// account.js - PBKDF2 password hashing, verification, and login lockout

import {
  LOGIN_LOCK_MS,
  LOGIN_MAX_FAILS,
  PBKDF2_ITERATIONS,
} from "./rules.js";

const SALT_BYTES = 16;
const HASH_BITS = 256;
const SALT_HEX_RE = /^[a-f0-9]{32}$/;
const HASH_HEX_RE = /^[a-f0-9]{64}$/;
const DUMMY_SALT = new Uint8Array(SALT_BYTES);
const ITERATION_CANDIDATES = [PBKDF2_ITERATIONS, 50000, 10000, 1000];
const MAX_LOCK_ENTRIES = 500;

let activeIterations = PBKDF2_ITERATIONS;
const loginFailures = new Map();

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeBytesEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function deriveBits(password, saltBytes) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const startIdx = Math.max(0, ITERATION_CANDIDATES.indexOf(activeIterations));
  let lastError;
  for (let i = startIdx; i < ITERATION_CANDIDATES.length; i += 1) {
    const iterations = ITERATION_CANDIDATES[i];
    try {
      const bits = await crypto.subtle.deriveBits(
        { name: "PBKDF2", salt: saltBytes, iterations, hash: "SHA-256" },
        key,
        HASH_BITS
      );
      activeIterations = iterations;
      return new Uint8Array(bits);
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

export async function hashPassword(password) {
  const saltBytes = new Uint8Array(SALT_BYTES);
  crypto.getRandomValues(saltBytes);
  const hashBytes = await deriveBits(password, saltBytes);
  return { salt: bytesToHex(saltBytes), hash: bytesToHex(hashBytes) };
}

export async function dummyVerify(password) {
  await deriveBits(password, DUMMY_SALT);
}

export async function verifyPassword(password, saltHex, hashHex) {
  if (
    typeof saltHex !== "string" ||
    typeof hashHex !== "string" ||
    !SALT_HEX_RE.test(saltHex) ||
    !HASH_HEX_RE.test(hashHex)
  ) {
    await dummyVerify(password);
    return false;
  }
  const derived = await deriveBits(password, hexToBytes(saltHex));
  return constantTimeBytesEqual(derived, hexToBytes(hashHex));
}

function pruneExpiredLocks(now) {
  for (const [key, entry] of loginFailures) {
    if (entry.lockedUntil > 0 && entry.lockedUntil <= now) {
      loginFailures.delete(key);
    }
  }
  for (const [key, entry] of loginFailures) {
    if (loginFailures.size < MAX_LOCK_ENTRIES) return;
    if (entry.lockedUntil <= now) loginFailures.delete(key);
  }
  while (loginFailures.size >= MAX_LOCK_ENTRIES) {
    const oldest = loginFailures.keys().next().value;
    if (oldest === undefined) break;
    loginFailures.delete(oldest);
  }
}

export function isLoginLocked(lowerName) {
  const entry = loginFailures.get(lowerName);
  if (!entry) return false;
  if (entry.lockedUntil > Date.now()) return true;
  if (entry.lockedUntil > 0) loginFailures.delete(lowerName);
  return false;
}

export function recordLoginFailure(lowerName) {
  const now = Date.now();
  let entry = loginFailures.get(lowerName);
  if (!entry || (entry.lockedUntil > 0 && entry.lockedUntil <= now)) {
    if (loginFailures.size >= MAX_LOCK_ENTRIES) pruneExpiredLocks(now);
    entry = { fails: 0, lockedUntil: 0 };
  }
  entry.fails += 1;
  if (entry.fails >= LOGIN_MAX_FAILS) {
    entry.lockedUntil = now + LOGIN_LOCK_MS;
  }
  loginFailures.set(lowerName, entry);
}

export function clearLoginFailures(lowerName) {
  loginFailures.delete(lowerName);
}

export function clearAllLoginFailures() {
  loginFailures.clear();
}
