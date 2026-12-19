// rules.js - Game constants, limits, and stock definitions

export const VERSION = "0.4";
export const START_CASH = 10000;
export const BANKRUPT_RATIO = 0.1;
export const BANKRUPT_THRESHOLD = START_CASH * BANKRUPT_RATIO;
export const TICK_MS = 2000;
export const RESET_DELAY_MS = 30000;
export const HISTORY_LIMIT = 120;
export const MAX_PLAYERS = 50;
export const MIN_PLAYERS_TO_END = 2;
export const MIN_PRICE = 1.0;
export const MAX_QTY = 1000000;
export const RATE_LIMIT_MAX = 10;
export const RATE_LIMIT_WINDOW_MS = 1000;
export const MAX_MESSAGE_BYTES = 50000;
export const CHAT_MAX_PLAYER = 300;
export const CHAT_MAX_ADMIN = 12000;
export const CHAT_KEEP = 50;
export const CHAT_COOLDOWN_MS = 1500;
export const CHAT_STORE_MAX_CHARS = 60000;
export const ADMIN_MAX_FAILS = 5;
export const ADMIN_LOCK_MS = 60000;
export const PASSWORD_MIN = 6;
export const PASSWORD_MAX = 64;
export const PBKDF2_ITERATIONS = 100000;
export const LOGIN_MAX_FAILS = 5;
export const LOGIN_LOCK_MS = 60000;
export const TRADE_HISTORY_KEEP = 50;
export const NAME_PATTERN = /^[A-Za-z0-9 ]{3,16}$/;
export const TOKEN_PATTERN = /^[a-f0-9]{48}$/;

export const STOCKS = Object.freeze([
  Object.freeze({
    ticker: "AERO",
    name: "AeroPulse Dynamics",
    sector: "Tech",
    startPrice: 145.0,
    drift: 0.0004,
    volatility: 0.022,
  }),
  Object.freeze({
    ticker: "QBIT",
    name: "Qubit Forge",
    sector: "Tech",
    startPrice: 260.0,
    drift: 0.0006,
    volatility: 0.028,
  }),
  Object.freeze({
    ticker: "CRYO",
    name: "CryoMed Labs",
    sector: "Health",
    startPrice: 88.5,
    drift: 0.0003,
    volatility: 0.018,
  }),
  Object.freeze({
    ticker: "VITA",
    name: "Vitalis Bio",
    sector: "Health",
    startPrice: 42.0,
    drift: 0.0002,
    volatility: 0.016,
  }),
  Object.freeze({
    ticker: "SOLR",
    name: "Solaris Grid",
    sector: "Energy",
    startPrice: 64.0,
    drift: 0.0003,
    volatility: 0.02,
  }),
  Object.freeze({
    ticker: "OREV",
    name: "OreVault Mining",
    sector: "Energy",
    startPrice: 28.5,
    drift: 0.0001,
    volatility: 0.024,
  }),
]);

export const SECTORS = Object.freeze(
  Array.from(new Set(STOCKS.map((stock) => stock.sector)))
);

export const STOCK_MAP = Object.freeze(
  Object.fromEntries(STOCKS.map((stock) => [stock.ticker, stock]))
);
