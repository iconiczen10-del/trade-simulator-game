// market.js - Pure geometric random-walk stock price engine

import {
  HISTORY_LIMIT,
  MIN_PRICE,
  SECTORS,
  STOCKS,
} from "./rules.js";

const MARKET_VOLATILITY = 0.008;
const SECTOR_VOLATILITY = 0.01;
const MEAN_REVERSION = 0.015;
const MAX_TICK_LOG_RETURN = 0.35;

function randomNormal() {
  const buf = new Uint32Array(2);
  crypto.getRandomValues(buf);
  const u1 = (buf[0] + 1) / 4294967296;
  const u2 = buf[1] / 4294967296;
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function roundCents(value) {
  return Math.round(value * 100) / 100;
}

export function createInitialMarket() {
  const prices = {};
  const history = {};
  for (const stock of STOCKS) {
    const start = roundCents(stock.startPrice);
    prices[stock.ticker] = start;
    history[stock.ticker] = [start];
  }
  return { tick: 0, prices, history };
}

export function stepMarket(market) {
  const marketFactor = randomNormal() * MARKET_VOLATILITY;
  const sectorFactors = {};
  for (const sector of SECTORS) {
    sectorFactors[sector] = randomNormal() * SECTOR_VOLATILITY;
  }

  const nextPrices = {};
  const nextHistory = {};

  for (const stock of STOCKS) {
    const current = market.prices[stock.ticker];
    const stockNoise = randomNormal() * stock.volatility;
    const reversion = MEAN_REVERSION * Math.log(stock.startPrice / current);
    const rawReturn =
      stock.drift +
      marketFactor +
      sectorFactors[stock.sector] +
      stockNoise +
      reversion;
    const clampedReturn = Math.max(
      -MAX_TICK_LOG_RETURN,
      Math.min(MAX_TICK_LOG_RETURN, rawReturn)
    );
    const candidate = roundCents(current * Math.exp(clampedReturn));
    const nextPrice = Math.max(MIN_PRICE, candidate);

    nextPrices[stock.ticker] = nextPrice;
    const prevList = market.history[stock.ticker] || [];
    const updatedList = [...prevList, nextPrice];
    nextHistory[stock.ticker] =
      updatedList.length > HISTORY_LIMIT
        ? updatedList.slice(-HISTORY_LIMIT)
        : updatedList;
  }

  return {
    tick: market.tick + 1,
    prices: nextPrices,
    history: nextHistory,
  };
}
