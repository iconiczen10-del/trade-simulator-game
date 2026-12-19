// board-view.js - Leaderboard and scrolling event feed view

export function createBoardView(onSelectPlayer) {
  const boardEl = document.getElementById("board-list");
  const feedEl = document.getElementById("event-feed");

  let lastBoardKey = "";
  let lastRenderedEventId = 0;

  function renderBoard(state) {
    const list = state.board || [];
    const key = list
      .map((r) => `${r.name}:${r.worth}:${r.status}`)
      .join("|") + `@${state.playerName}`;
    if (key === lastBoardKey) return;
    lastBoardKey = key;

    boardEl.textContent = "";
    if (list.length === 0) {
      const empty = document.createElement("div");
      empty.className = "empty-note";
      empty.textContent = "Waiting for traders...";
      boardEl.appendChild(empty);
      return;
    }

    list.forEach((entry, idx) => {
      const row = document.createElement("button");
      row.type = "button";
      let cls = "board-row board-row-btn";
      if (entry.name === state.playerName) cls += " is-you";
      if (entry.status === "bankrupt") cls += " is-bankrupt";
      row.className = cls;
      row.addEventListener("click", () => {
        if (onSelectPlayer) onSelectPlayer(entry.name);
      });

      const left = document.createElement("span");
      left.textContent = `${idx + 1}. ${entry.name}`;
      const right = document.createElement("span");
      right.textContent = `$${entry.worth.toFixed(2)}`;
      row.append(left, right);
      boardEl.appendChild(row);
    });
  }

  function renderEvents(state) {
    const events = state.events || [];
    if (events.length === 0) return;
    const newest = events[events.length - 1];
    if (newest.id === lastRenderedEventId) return;

    if (events[0].id > lastRenderedEventId || feedEl.childElementCount === 0) {
      feedEl.textContent = "";
      lastRenderedEventId = 0;
    }

    for (const ev of events) {
      if (ev.id <= lastRenderedEventId) continue;
      const line = document.createElement("div");
      line.className = `event-line ev-${ev.kind}`;
      line.textContent = `[t${ev.tick}] ${ev.text}`;
      feedEl.appendChild(line);
      lastRenderedEventId = ev.id;
    }

    while (feedEl.childElementCount > 60) {
      feedEl.removeChild(feedEl.firstElementChild);
    }
    feedEl.scrollTop = feedEl.scrollHeight;
  }

  return {
    render(state, dirty) {
      if (dirty.board || dirty.screen) renderBoard(state);
      if (dirty.events) renderEvents(state);
    },
  };
}
