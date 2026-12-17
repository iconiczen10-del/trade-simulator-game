<!-- changelog.md - Additive release changelog for the trading game -->
# Changelog

## v0.3 (Front End) - 2026-12-17
- Added World Chat panel (`chat-view.js`, `styles-chat.css`) with plain-text rendering, smart auto-scroll, character counter, 400-char collapse toggles, Tradegod/AI tags, and `/admin PASSWORD` login handling.
- Added closable Trading Manual panel (`manual.js`, `manual-view.js`) accessible from the header and closing via Escape or Close button.
- Wired `chat`, `chatlog`, and `admin` protocol messages (`net.js`, `store.js`, `events-log.js`, `app.js`, `index.html`, `styles-layout.css`), and updated front-end `VERSION` in `config.js` to `0.3`.

## v0.3 - 2026-12-17
- Added persistent world chat (`chat-log.js`, `chat-actions.js`) with 50-message/60,000-char storage caps, control-character stripping, player cooldowns, and round-reset clearing.
- Added constant-time `ADMIN_PASSWORD` authentication with brute-force lockout (`admin.js`) and per-connection admin tagging.
- Updated protocol validation and builders (`messages.js`, `room-actions.js`, `game-room.js`, `rules.js`) for `chat`, `chatlog`, and `admin` messages, and bumped Worker version to `0.3`.

## v0.2.2 - 2026-12-17
- Connected the front end to the live Worker address.

## v0.2.1 - 2026-12-17
- Set the allowed origin for the GitHub Pages site and synced the version number across the Worker and the front end.

## v0.2 - 2026-12-16
- Added static dark-mode trading dashboard front end (`index.html`, `styles-base.css`, `styles-layout.css`, `styles-dashboard.css`, `styles-panels.css`, `styles-overlays.css`, `config.js`, `app.js`) using plain ES modules and system monospace typography.
- Added WebSocket client with exponential-backoff auto-reconnect and `localStorage` session token recovery (`net.js`), plus `requestAnimationFrame`-batched client state (`store.js`, `events-log.js`).
- Added high-DPI Canvas line charts and sparklines (`chart.js`, `market-view.js`, `main-chart-view.js`, `portfolio-view.js`), live leaderboard and event feed (`board-view.js`), trade bar (`trade-view.js`), and CLI with history and Tab ticker completion (`commands.js`).
- Moved Worker command handlers from `commands.js` to `room-actions.js` so root front-end and Worker files remain conflict-free.

## v0.1 - 2026-12-16
- Added Cloudflare Worker entry (`worker.js`) and configuration (`wrangler.toml`) with Origin validation and WebSocket routing to a single `GameRoom` Durable Object.
- Added `GameRoom` (`game-room.js`, `commands.js`) using the WebSocket Hibernation API, alarm-driven 2-second ticks, and persistent `ctx.storage` state.
- Added pure geometric random-walk market engine (`market.js`) using `crypto.getRandomValues` for 6 stocks across 3 sectors with 120-tick history.
- Added player lifecycle, token reconnection, fee-free whole-share trading, bankruptcy elimination, and 30-second post-round reset (`players.js`, `rules.js`).
- Added strict JSON message parsing, input bounds validation, and 10 msg/sec per-connection rate limiting (`messages.js`, `rate-limit.js`).
