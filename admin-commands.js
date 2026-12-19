// admin-commands.js - Handles /kick NAME in the chat input with confirmation

const CONFIRM_WINDOW_MS = 10000;

export function createAdminCommands(store, net) {
  let armedName = "";
  let armTimer = 0;

  function clearArm() {
    armedName = "";
    if (armTimer) {
      clearTimeout(armTimer);
      armTimer = 0;
    }
  }

  function handleChatCommand(raw) {
    const trimmed = raw.trim();
    const match = trimmed.match(/^\/kick(?:\s+(.*))?$/i);
    if (!match) return false;

    const state = store.getState();
    if (!state.isAdmin) {
      store.addChatSystem("Not allowed");
      return true;
    }

    const target = (match[1] || "").trim();
    if (!target) {
      clearArm();
      store.addChatSystem("Usage: /kick NAME");
      return true;
    }

    const lower = target.toLowerCase();
    if (lower === state.playerName.toLowerCase()) {
      clearArm();
      store.addChatSystem("You cannot kick yourself");
      return true;
    }

    if (armedName === lower) {
      clearArm();
      net.sendKick(target);
      return true;
    }

    clearArm();
    armedName = lower;
    armTimer = setTimeout(clearArm, CONFIRM_WINDOW_MS);
    store.addChatSystem(`Type /kick ${target} again within 10s to confirm.`);
    return true;
  }

  return { handleChatCommand, clearArm };
}
