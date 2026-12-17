// manual-view.js - Closable Manual modal rendered from manual.js

import { MANUAL_SECTIONS } from "./manual.js";
import { createManualIcon, createManualLogo } from "./manual-logo.js";

export function createManualView() {
  const openBtn = document.getElementById("manual-btn");
  const overlay = document.getElementById("manual-overlay");
  const closeBtn = document.getElementById("manual-close");
  const bodyEl = document.getElementById("manual-body");

  openBtn.prepend(createManualIcon());

  const logoWrap = document.createElement("div");
  logoWrap.className = "manual-logo-wrap";
  logoWrap.appendChild(createManualLogo());
  bodyEl.appendChild(logoWrap);

  for (const section of MANUAL_SECTIONS) {
    const block = document.createElement("section");
    block.className = "manual-section";

    const heading = document.createElement("h3");
    heading.textContent = section.title;
    block.appendChild(heading);

    const list = document.createElement("ul");
    for (const text of section.lines) {
      const item = document.createElement("li");
      item.textContent = text;
      list.appendChild(item);
    }
    block.appendChild(list);
    bodyEl.appendChild(block);
  }

  function setOpen(visible) {
    overlay.hidden = !visible;
    if (visible) {
      closeBtn.focus();
    } else {
      openBtn.focus();
    }
  }

  openBtn.addEventListener("click", () => setOpen(true));
  closeBtn.addEventListener("click", () => setOpen(false));
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) setOpen(false);
  });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !overlay.hidden) {
      setOpen(false);
    }
  });
}
