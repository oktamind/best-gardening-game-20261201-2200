// Sunpatch Garden — input.
// One file, one job: mouse and keyboard, mapped onto the garden, shop, tools
// and buttons the renderer draws.

import { CROPS, TOOLS } from './config.js';
import { applyTool, dismissDaySummary, endDay } from './garden.js';
import { buySeed, sellHarvest } from './shop.js';
import { LAYOUT, bedAt, buyButtonRect, shopRowAt, toolAt } from './render.js';
import { setMessage } from './state.js';
import { sfx, sfxFor } from './audio.js';

function inRect(r, x, y) {
  return r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function attachInput(canvas, state) {
  function toGameCoords(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = toGameCoords(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;
    state.mouse.inside = true;
    state.hoverBed = bedAt(p.x, p.y);
  });

  canvas.addEventListener('pointerleave', () => {
    state.mouse.inside = false;
    state.hoverBed = -1;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const p = toGameCoords(event);
    state.mouse.x = p.x;
    state.mouse.y = p.y;

    // Day-end modal swallows clicks until dismissed.
    if (state.screen === 'dayend') {
      if (inRect(LAYOUT.continueBtn, p.x, p.y)) dismissDaySummary(state);
      return;
    }

    // End Day button.
    if (inRect(LAYOUT.endDayBtn, p.x, p.y)) {
      endDay(state);
      sfx.dayEnd();
      return;
    }

    // Sell harvest button.
    if (inRect(LAYOUT.sellBtn, p.x, p.y)) {
      const earned = sellHarvest(state);
      if (earned > 0) sfx.coin();
      return;
    }

    // Seed shop: buy button first, then row selection.
    const shopRow = shopRowAt(p.x, p.y);
    if (shopRow >= 0) {
      if (inRect(buyButtonRect(shopRow), p.x, p.y)) {
        buySeed(state, CROPS[shopRow].id, 1);
      } else {
        state.selectedCrop = CROPS[shopRow].id;
        state.tool = 'seeds';
        setMessage(state, `${CROPS[shopRow].name} selected — click a bed to plant it (${CROPS[shopRow].daysToGrow} watered nights to harvest).`);
      }
      return;
    }

    // Tool belt.
    const toolIndex = toolAt(p.x, p.y);
    if (toolIndex >= 0) {
      state.tool = TOOLS[toolIndex].id;
      setMessage(state, `${TOOLS[toolIndex].name} ready — ${TOOLS[toolIndex].hint.toLowerCase()}`);
      return;
    }

    // Garden bed: apply the selected tool.
    const bed = bedAt(p.x, p.y);
    if (bed >= 0) {
      const tool = state.tool;
      const did = applyTool(state, bed);
      sfxFor(tool, did);
      return;
    }
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (state.screen === 'dayend') {
      if (key === 'enter' || key === ' ') { dismissDaySummary(state); event.preventDefault(); }
      return;
    }
    // Tool shortcuts 1-6.
    const toolIndex = TOOLS.findIndex((t) => t.key === key);
    if (toolIndex >= 0) {
      state.tool = TOOLS[toolIndex].id;
      setMessage(state, `${TOOLS[toolIndex].name} ready — ${TOOLS[toolIndex].hint.toLowerCase()}`);
      return;
    }
    // Cycle seed with Q / cycle tool with Tab.
    if (key === 'q') {
      const i = CROPS.findIndex((c) => c.id === state.selectedCrop);
      state.selectedCrop = CROPS[(i + 1) % CROPS.length].id;
      state.tool = 'seeds';
      setMessage(state, `${CROPS[(i + 1) % CROPS.length].name} selected.`);
      return;
    }
    if (key === 'enter') {
      endDay(state);
      event.preventDefault();
      return;
    }
    if (key === 's') {
      sellHarvest(state);
      return;
    }
    if (key === 'h') {
      setMessage(state, 'Tools: 1 seeds · 2 watering can · 3 hoe · 4 compost · 5 harvest · 6 inspect · Q next seed · S sell · Enter end day.');
    }
  });
}
