// app.js - Front-end bootstrap wiring network, state store, and dashboard views

import { createAuthView } from "./auth-view.js";
import { createBoardView } from "./board-view.js";
import { createChatView } from "./chat-view.js";
import { createCommandLine } from "./commands.js";
import { VERSION } from "./config.js";
import { createMainChartView } from "./main-chart-view.js";
import { createManualView } from "./manual-view.js";
import { createMarketView } from "./market-view.js";
import { createNet } from "./net.js";
import { createPortfolioView } from "./portfolio-view.js";
import { createProfileView } from "./profile-view.js";
import { createStore } from "./store.js";
import { createTradeView } from "./trade-view.js";

const dashScreen = document.getElementById("dashboard-screen");
const joinVersionEl = document.getElementById("join-version");
const appVersionEl = document.getElementById("app-version");
const headerPlayerEl = document.getElementById("header-player");
const adminBadgeEl = document.getElementById("admin-badge");
const headerTickEl = document.getElementById("header-tick");
const connDotEl = document.getElementById("conn-dot");
const connTextEl = document.getElementById("conn-text");
const winnerOverlay = document.getElementById("winner-overlay");
const winnerNameEl = document.getElementById("winner-name");

const versionLabel = `v${VERSION}`;
joinVersionEl.textContent = versionLabel;
appVersionEl.textContent = versionLabel;

let profileView;
let authView;
const store = createStore();
const net = createNet({
  onStatus: (status) => store.setStatus(status),
  onJoined: (msg) => store.setJoined(msg),
  onHistory: (msg) => store.setHistory(msg),
  onState: (msg) => store.setState(msg),
  onChat: (msg) => store.addChatMessage(msg),
  onChatLog: (msg) => store.setChatLog(msg),
  onAdmin: (msg) => store.setAdminResult(msg),
  onProfile: (msg) => profileView.setProfile(msg),
  onNotice: (msg) => store.addEvent(msg.text || "Notice", "warn"),
  onKicked: (msg) => {
    profileView.close();
    store.resetSession("");
    authView.showKicked(msg.message);
  },
  onError: (msg) => {
    profileView.handleError(msg);
    store.recordError(msg);
  },
  onReset: (msg) => store.resetSession(msg),
});

authView = createAuthView(store, net);
profileView = createProfileView(store, net);
const marketView = createMarketView(
  document.getElementById("market-list"),
  (ticker) => store.selectTicker(ticker)
);
const mainChartView = createMainChartView();
const portfolioView = createPortfolioView((ticker) => store.selectTicker(ticker));
const boardView = createBoardView((name) => profileView.open(name));
const chatView = createChatView(store, net);
const tradeView = createTradeView(store, net);
const commandLine = createCommandLine(store, net);
createManualView();

let lastTickStr = "";
let lastConn = "";

function renderChrome(state, dirty) {
  if (dirty.screen || dirty.admin) {
    dashScreen.hidden = !state.joined;
    headerPlayerEl.textContent = state.playerName;
    adminBadgeEl.hidden = !state.isAdmin;
    const ended = state.joined && state.phase === "ended";
    winnerOverlay.hidden = !ended;
    if (ended) {
      winnerNameEl.textContent = state.winner
        ? `Winner: ${state.winner}`
        : "No Surviving Traders";
    }
  }

  if (dirty.status || dirty.screen) {
    const label =
      state.connStatus === "live"
        ? "live"
        : state.connStatus === "reconnecting"
          ? "reconnecting..."
          : "connecting...";
    if (state.connStatus !== lastConn) {
      lastConn = state.connStatus;
      connDotEl.className = `conn-dot ${state.connStatus}`;
      connTextEl.textContent = label;
    }
  }

  const tickStr = `Tick ${state.tick}`;
  if (tickStr !== lastTickStr) {
    headerTickEl.textContent = tickStr;
    lastTickStr = tickStr;
  }
}

store.subscribe((state, dirty) => {
  renderChrome(state, dirty);
  authView.render(state, dirty);
  profileView.render(state, dirty);
  marketView.render(state, dirty);
  mainChartView.render(state, dirty);
  portfolioView.render(state, dirty);
  boardView.render(state, dirty);
  chatView.render(state, dirty);
  tradeView.render(state, dirty);
  commandLine.render(state, dirty);
});

let resizeRaf = 0;
window.addEventListener("resize", () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    const state = store.getState();
    marketView.redrawAll(state);
    mainChartView.redraw(state);
    portfolioView.redraw(state);
  });
});

net.connect();
