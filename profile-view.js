// profile-view.js - Closable public player profile panel with polling and admin kick

import { PROFILE_POLL_MS } from "./config.js";
import { renderHoldingsTable, renderTradesTable } from "./profile-tables.js";

export function createProfileView(store, net) {
  const overlay = document.getElementById("profile-overlay");
  const closeBtn = document.getElementById("profile-close");
  const nameEl = document.getElementById("profile-name");
  const statusEl = document.getElementById("profile-status");
  const cashEl = document.getElementById("profile-cash");
  const worthEl = document.getElementById("profile-worth");
  const holdingsBody = document.getElementById("profile-holdings");
  const tradesBody = document.getElementById("profile-trades");
  const noteEl = document.getElementById("profile-note");
  const kickBtn = document.getElementById("profile-kick-btn");

  let targetName = "";
  let currentProfile = null;
  let pollTimer = 0;
  let kickArmed = false;
  let kickTimer = 0;

  function resetKickArm() {
    kickArmed = false;
    if (kickTimer) {
      clearTimeout(kickTimer);
      kickTimer = 0;
    }
    kickBtn.textContent = "Kick";
    kickBtn.classList.remove("is-armed");
  }

  function stopPolling() {
    if (pollTimer) {
      clearInterval(pollTimer);
      pollTimer = 0;
    }
  }

  function close() {
    stopPolling();
    resetKickArm();
    targetName = "";
    currentProfile = null;
    overlay.hidden = true;
  }

  function syncKickButton(state) {
    const canKick =
      state.isAdmin &&
      Boolean(targetName) &&
      targetName.toLowerCase() !== state.playerName.toLowerCase();
    kickBtn.hidden = !canKick;
    if (!canKick) resetKickArm();
  }

  function renderProfile(profile, prices) {
    nameEl.textContent = profile.name;
    statusEl.textContent = profile.status;
    statusEl.className = `profile-status status-${profile.status}`;
    cashEl.textContent = `$${Number(profile.cash || 0).toFixed(2)}`;
    worthEl.textContent = `$${Number(profile.worth || 0).toFixed(2)}`;
    noteEl.textContent = "";
    renderHoldingsTable(holdingsBody, profile.holdings, prices);
    renderTradesTable(tradesBody, profile.trades);
  }

  function open(name) {
    if (!name) return;
    targetName = name;
    currentProfile = null;
    resetKickArm();
    nameEl.textContent = name;
    statusEl.textContent = "loading";
    statusEl.className = "profile-status";
    cashEl.textContent = "--";
    worthEl.textContent = "--";
    holdingsBody.textContent = "";
    tradesBody.textContent = "";
    noteEl.textContent = "Loading profile...";
    overlay.hidden = false;
    syncKickButton(store.getState());
    net.requestProfile(name);
    stopPolling();
    pollTimer = setInterval(() => {
      if (targetName && store.getState().connStatus === "live") {
        net.requestProfile(targetName);
      }
    }, PROFILE_POLL_MS);
    closeBtn.focus();
  }

  kickBtn.addEventListener("click", () => {
    if (!targetName) return;
    if (!kickArmed) {
      kickArmed = true;
      kickBtn.textContent = "Confirm kick?";
      kickBtn.classList.add("is-armed");
      kickTimer = setTimeout(resetKickArm, 4000);
      return;
    }
    const name = targetName;
    resetKickArm();
    net.sendKick(name);
    close();
  });

  closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", (e) => { if (e.target === overlay) close(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && !overlay.hidden) close(); });

  return {
    open,
    close,
    setProfile(msg) {
      if (!targetName || msg.name.toLowerCase() !== targetName.toLowerCase()) return;
      currentProfile = msg;
      renderProfile(msg, store.getState().prices);
    },
    handleError(message) {
      if (targetName && message === "No such player") {
        store.addEvent(`Profile closed: ${targetName} no longer exists`, "warn");
        close();
      }
    },
    render(state, dirty) {
      if (!state.joined && !overlay.hidden) { close(); return; }
      if (overlay.hidden) return;
      if (dirty.admin || dirty.screen) syncKickButton(state);
      if (dirty.market && currentProfile) renderProfile(currentProfile, state.prices);
    },
  };
}
