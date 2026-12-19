// auth-view.js - Join/Log in tabs, password form, and Log out button

import { PASSWORD_MAX, PASSWORD_MIN } from "./config.js";

export function createAuthView(store, net) {
  const joinScreen = document.getElementById("join-screen");
  const tabJoin = document.getElementById("tab-join");
  const tabLogin = document.getElementById("tab-login");
  const form = document.getElementById("join-form");
  const nameInput = document.getElementById("join-name");
  const passInput = document.getElementById("join-password");
  const submitBtn = document.getElementById("join-btn");
  const errorEl = document.getElementById("join-error");
  const connDotEl = document.getElementById("join-conn-dot");
  const connTextEl = document.getElementById("join-conn-text");
  const logoutBtn = document.getElementById("logout-btn");
  const kickedOverlay = document.getElementById("kicked-overlay");
  const kickedMsgEl = document.getElementById("kicked-message");
  const kickedDismiss = document.getElementById("kicked-dismiss");

  let mode = "join";
  let lastConn = "";
  let loggingOut = false;

  passInput.minLength = PASSWORD_MIN;
  passInput.maxLength = PASSWORD_MAX;

  kickedDismiss.addEventListener("click", () => {
    kickedOverlay.hidden = true;
    nameInput.focus();
  });

  function showKicked(message) {
    kickedMsgEl.textContent = message || "You were removed by tradegod.";
    kickedOverlay.hidden = false;
    kickedDismiss.focus();
  }

  function setMode(nextMode) {
    if (mode === nextMode) return;
    mode = nextMode;
    const isJoin = mode === "join";
    tabJoin.classList.toggle("is-active", isJoin);
    tabLogin.classList.toggle("is-active", !isJoin);
    tabJoin.setAttribute("aria-selected", String(isJoin));
    tabLogin.setAttribute("aria-selected", String(!isJoin));
    passInput.autocomplete = isJoin ? "new-password" : "current-password";
    passInput.value = "";
    submitBtn.textContent = isJoin ? "Join Exchange" : "Log in";
    store.clearJoinError();
    errorEl.textContent = "";
    nameInput.focus();
  }

  tabJoin.addEventListener("click", () => setMode("join"));
  tabLogin.addEventListener("click", () => setMode("login"));

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = nameInput.value.trim();
    const password = passInput.value;
    passInput.value = "";
    if (!name || password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
      store.recordError(`Password must be ${PASSWORD_MIN}-${PASSWORD_MAX} characters`);
      return;
    }
    const sent = mode === "join" ? net.join(name, password) : net.login(name, password);
    if (!sent) {
      store.recordError("Wait for connection before continuing");
    }
  });

  logoutBtn.addEventListener("click", () => {
    if (loggingOut) return;
    loggingOut = true;
    logoutBtn.disabled = true;
    passInput.value = "";
    if (!net.logout()) {
      loggingOut = false;
      logoutBtn.disabled = false;
      store.resetSession("");
    }
  });

  function render(state, dirty) {
    if (dirty.screen) {
      joinScreen.hidden = state.joined;
      logoutBtn.hidden = !state.joined;
      errorEl.textContent = state.joinError;
      if (!state.joined) {
        loggingOut = false;
        logoutBtn.disabled = false;
        passInput.value = "";
      }
    }

    if (dirty.status || dirty.screen) {
      if (state.connStatus !== lastConn) {
        lastConn = state.connStatus;
        connDotEl.className = `conn-dot ${state.connStatus}`;
        connTextEl.textContent =
          state.connStatus === "live"
            ? "live"
            : state.connStatus === "reconnecting"
              ? "reconnecting..."
              : "connecting...";
      }
      submitBtn.disabled = state.connStatus !== "live";
    }
  }

  return { render, showKicked };
}
