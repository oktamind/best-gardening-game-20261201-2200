// Sunpatch Garden — rendering.
// One file, one job: draw the whole game on the canvas and answer hit tests.
// Layout is fixed at 1280x720 and scaled by CSS to the window.

import { BED_COLS, BED_ROWS, CANVAS_HEIGHT, CANVAS_WIDTH, CROPS, ENERGY_PER_DAY, SEASONS, STAGE_NAMES, TOOLS, WEATHERS } from './config.js';
import { cropDef, hasCompanion, isReady, nightsLeft } from './garden.js';
import { basketValue, orderProgress } from './shop.js';
import { drawPlant, drawWateringCan, drawWeed } from './plants.js';
import { seasonOf } from './state.js';

// ---- layout (exported so input.js hit-tests the same rectangles) ----
export const LAYOUT = {
  topBar: { x: 0, y: 0, w: CANVAS_WIDTH, h: 54 },
  endDayBtn: { x: 1150, y: 9, w: 118, h: 36 },
  garden: { x: 224, y: 62, w: 720, h: 596 },
  bedGap: 12,
  leftPanel: { x: 8, y: 62, w: 208, h: 596 },
  rightPanel: { x: 952, y: 62, w: 320, h: 596 },
  bottomBar: { x: 0, y: 664, w: CANVAS_WIDTH, h: 56 },
  sellBtn: { x: 0, y: 0, w: 0, h: 0 }, // filled in by render
  dayEndModal: { x: 390, y: 170, w: 500, h: 330 },
  continueBtn: { x: 560, y: 440, w: 160, h: 40 },
};

export function bedRect(index) {
  const cols = BED_COLS;
  const rows = BED_ROWS;
  const g = LAYOUT.garden;
  const cellW = g.w / cols;
  const cellH = g.h / rows;
  const col = index % cols;
  const row = Math.floor(index / cols);
  const gap = LAYOUT.bedGap;
  return {
    x: g.x + col * cellW + gap / 2,
    y: g.y + row * cellH + gap / 2,
    w: cellW - gap,
    h: cellH - gap,
  };
}

export function bedAt(x, y) {
  for (let i = 0; i < BED_COLS * BED_ROWS; i += 1) {
    const r = bedRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

// Seed shop rows: one per crop, inside the left panel.
export function shopRowRect(cropIndex) {
  const p = LAYOUT.leftPanel;
  return { x: p.x + 8, y: p.y + 92 + cropIndex * 46, w: p.w - 16, h: 42 };
}

export function shopRowAt(x, y) {
  for (let i = 0; i < CROPS.length; i += 1) {
    const r = shopRowRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

export function buyButtonRect(cropIndex) {
  const r = shopRowRect(cropIndex);
  return { x: r.x + r.w - 62, y: r.y + 6, w: 54, h: 30 };
}

// Tool belt: a row of six tools at the bottom of the left panel.
export function toolRect(toolIndex) {
  const p = LAYOUT.leftPanel;
  return { x: p.x + 8 + (toolIndex % 3) * 66, y: p.y + p.h - 96 + Math.floor(toolIndex / 3) * 46, w: 60, h: 40 };
}

export function toolAt(x, y) {
  for (let i = 0; i < TOOLS.length; i += 1) {
    const r = toolRect(i);
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return i;
  }
  return -1;
}

function inRect(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function weatherDef(id) {
  return WEATHERS.find((w) => w.id === id) || WEATHERS[0];
}

// ---- the frame ----
export function render(ctx, state, now) {
  const season = seasonOf(state);
  const seasonDef = SEASONS[season.index];

  // Sky + grass.
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  sky.addColorStop(0, seasonDef.sky);
  sky.addColorStop(1, '#e8f5d8');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Decorative sun / clouds / drifting petals.
  drawSkyDecor(ctx, state, now, seasonDef);

  renderTopBar(ctx, state, season, seasonDef);
  renderLeftPanel(ctx, state);
  renderGarden(ctx, state, now);
  renderRightPanel(ctx, state, season, seasonDef);
  renderBottomBar(ctx, state);
  renderCursorTool(ctx, state);
  renderFlashes(ctx, state);
  if (state.screen === 'dayend' && state.daySummary) renderDayEnd(ctx, state);
}

function drawSkyDecor(ctx, state, now, seasonDef) {
  // Sun.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(1180, 30, 20, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,77,0.6)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + now / 4000;
    ctx.beginPath();
    ctx.moveTo(1180 + Math.cos(a) * 26, 30 + Math.sin(a) * 26);
    ctx.lineTo(1180 + Math.cos(a) * 34, 30 + Math.sin(a) * 34);
    ctx.stroke();
  }
  // Clouds drift slowly.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 3; i += 1) {
    const cx = ((now / 60 + i * 430) % 1500) - 110;
    const cy = 18 + i * 16;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.arc(cx + 16, cy + 3, 11, 0, Math.PI * 2);
    ctx.arc(cx - 16, cy + 4, 10, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderTopBar(ctx, state, season, seasonDef) {
  const b = LAYOUT.topBar;
  ctx.fillStyle = 'rgba(46,74,32,0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  text(ctx, '🌻 Sunpatch Garden', 16, b.y + 28, 24, '#fff', 'left', true);
  text(ctx, `Day ${state.day} · ${season.def.name} ${season.dayInSeason}/10`, 310, b.y + 28, 17, '#d8f0c0');
  const w = weatherDef(state.weather);
  text(ctx, `${w.icon} ${w.name}`, 520, b.y + 28, 17, '#ffe9a8', 'left', true);
  text(ctx, `🪙 ${state.coins} coins`, 660, b.y + 28, 17, '#ffd94d', 'left', true);
  // Energy bar.
  text(ctx, '⚡', 800, b.y + 28, 17, '#fff');
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 822, b.y + 17, 120, 20, 10); ctx.fill();
  ctx.fillStyle = state.energy > 6 ? '#7ccb55' : '#e07b39';
  const ew = Math.max(0, (state.energy / ENERGY_PER_DAY) * 116);
  if (ew > 0) { roundRect(ctx, 824, b.y + 19, ew, 16, 8); ctx.fill(); }
  text(ctx, `${state.energy}/${ENERGY_PER_DAY}`, 882, b.y + 28, 13, '#fff', 'center', true);
  // End Day button.
  const e = LAYOUT.endDayBtn;
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, e.x, e.y, e.w, e.h, 10); ctx.fill();
  ctx.strokeStyle = '#8a6d00'; ctx.lineWidth = 2; roundRect(ctx, e.x, e.y, e.w, e.h, 10); ctx.stroke();
  text(ctx, '🌙 End Day', e.x + e.w / 2, e.y + e.h / 2 + 1, 16, '#3a2c00', 'center', true);
}

function renderLeftPanel(ctx, state) {
  const p = LAYOUT.leftPanel;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14); ctx.fill();
  ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 1.5; roundRect(ctx, p.x, p.y, p.w, p.h, 14); ctx.stroke();

  text(ctx, '🌱 Seed Shop', p.x + 12, p.y + 24, 17, '#2e4a20', 'left', true);
  text(ctx, 'Click a row to pick a seed,', p.x + 12, p.y + 46, 11, '#6b7a5a');
  text(ctx, 'Buy to stock up.', p.x + 12, p.y + 60, 11, '#6b7a5a');

  CROPS.forEach((crop, i) => {
    const r = shopRowRect(i);
    const selected = state.selectedCrop === crop.id;
    const owned = state.seeds[crop.id] ?? 0;
    ctx.fillStyle = selected ? '#e8f5d8' : i % 2 ? '#f6f2e6' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    if (selected) { ctx.strokeStyle = '#5da83c'; ctx.lineWidth = 2.5; roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke(); }
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(r.x + 14, r.y + 21, 8, 0, Math.PI * 2); ctx.fill();
    text(ctx, crop.name, r.x + 28, r.y + 15, 13, '#2e4a20', 'left', true);
    text(ctx, `×${owned} · ${crop.daysToGrow}d`, r.x + 28, r.y + 31, 11, '#6b7a5a');
    const buy = buyButtonRect(i);
    ctx.fillStyle = state.coins >= crop.seedCost ? '#5da83c' : '#b9b9a8';
    roundRect(ctx, buy.x, buy.y, buy.w, buy.h, 6); ctx.fill();
    text(ctx, `+1 · ${crop.seedCost}c`, buy.x + buy.w / 2, buy.y + buy.h / 2 + 1, 11, '#fff', 'center', true);
  });

  // Tool belt.
  const beltY = p.y + p.h - 104;
  text(ctx, '🧰 Tools  (keys 1–6)', p.x + 12, beltY - 8, 14, '#2e4a20', 'left', true);
  TOOLS.forEach((tool, i) => {
    const r = toolRect(i);
    const selected = state.tool === tool.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#f6f2e6';
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.fill();
    ctx.strokeStyle = selected ? '#e07b39' : '#b8a888';
    ctx.lineWidth = selected ? 2.5 : 1.5;
    roundRect(ctx, r.x, r.y, r.w, r.h, 8); ctx.stroke();
    const icon = toolIcon(tool.id);
    if (tool.id === 'water') drawWateringCan(ctx, r.x + r.w / 2, r.y + r.h / 2 + 2, 13, 0.35);
    else text(ctx, icon, r.x + r.w / 2, r.y + 13, 16, '#2e4a20', 'center');
    text(ctx, tool.name.split(' ')[0], r.x + r.w / 2, r.y + r.h - 9, 9, '#2e4a20', 'center', true);
  });
}

function toolIcon(toolId) {
  return { seeds: '🌱', water: '', hoe: '⛏', compost: '🍂', harvest: '🧺', inspect: '🔍' }[toolId] || '•';
}

function renderGarden(ctx, state, now) {
  const g = LAYOUT.garden;
  // Grass lawn with a soft fence line.
  ctx.fillStyle = '#8fce62';
  roundRect(ctx, g.x - 6, g.y - 6, g.w + 12, g.h + 12, 16); ctx.fill();
  ctx.fillStyle = '#7ec850';
  roundRect(ctx, g.x, g.y, g.w, g.h, 12); ctx.fill();
  // Fence posts along the top edge.
  ctx.fillStyle = '#a8763e';
  for (let x = g.x + 14; x < g.x + g.w - 10; x += 46) ctx.fillRect(x, g.y - 2, 8, 12);

  state.beds.forEach((bed, i) => renderBed(ctx, state, bed, i, now));
}

function renderBed(ctx, state, bed, index, now) {
  const r = bedRect(index);
  const cx = r.x + r.w / 2;
  const baseY = r.y + r.h - 34;
  const hovered = state.hoverBed === index;

  // Ready crops pulse a golden glow.
  if (bed.crop && isReady(bed)) {
    const pulse = 0.5 + 0.3 * Math.sin(now / 350);
    ctx.strokeStyle = `rgba(242,183,5,${pulse})`;
    ctx.lineWidth = 4;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12); ctx.stroke();
  } else if (hovered) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 12); ctx.stroke();
  }

  // Soil: darker when moist.
  const moist = bed.moisture / 100;
  const soilR = Math.round(138 - moist * 55);
  const soilG = Math.round(90 - moist * 30);
  const soilB = Math.round(51 - moist * 12);
  ctx.fillStyle = `rgb(${soilR},${soilG},${soilB})`;
  roundRect(ctx, r.x, r.y + 58, r.w, r.h - 92, 10); ctx.fill();
  // Soil ridges.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(r.x + 8, r.y + 58 + ((r.h - 92) / 4) * i);
    ctx.lineTo(r.x + r.w - 8, r.y + 58 + ((r.h - 92) / 4) * i);
    ctx.stroke();
  }

  if (bed.crop) {
    const def = cropDef(bed.crop);
    drawPlant(ctx, bed.crop, bed.stage, cx, baseY, 52);
    if (bed.weed) drawWeed(ctx, r.x + 26, baseY, 16);
    // Stage label + name.
    const stage = Math.floor(bed.stage);
    text(ctx, def.name, cx, r.y + 16, 14, '#2e4a20', 'center', true);
    text(ctx, isReady(bed) ? '★ READY ★' : `${STAGE_NAMES[stage]} · ${nightsLeft(bed)} night${nightsLeft(bed) === 1 ? '' : 's'} left`, cx, r.y + 33, 11, isReady(bed) ? '#b8860b' : '#4a5a3a', 'center', isReady(bed));
    const tags = [];
    if (bed.compost) tags.push('🍂 fertilised');
    if (hasCompanion(state, index)) tags.push('🤝 companion +25%');
    if (bed.weed) text(ctx, '⚠ weeds!', cx, r.y + 48, 10, '#a83226', 'center', true);
    else if (tags.length > 0) text(ctx, tags.join(' · '), cx, r.y + 48, 10, '#7a5c2e', 'center');
  } else {
    text(ctx, bed.weed ? '🌿 Weeds!' : 'Empty bed', cx, r.y + 20, 13, '#4a5a3a', 'center', true);
    text(ctx, bed.weed ? 'Hoe it clean' : 'Plant a seed', cx, r.y + 38, 11, '#6b7a5a', 'center');
    if (bed.weed) drawWeed(ctx, cx - 30, baseY, 18);
  }

  // Moisture bar at the bottom of the bed.
  const barY = r.y + r.h - 24;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  roundRect(ctx, r.x + 10, barY, r.w - 20, 10, 5); ctx.fill();
  ctx.fillStyle = bed.moisture >= 25 ? '#3f8fbf' : '#e07b39';
  const mw = Math.max(0, ((r.w - 24) * bed.moisture) / 100);
  if (mw > 0) { roundRect(ctx, r.x + 12, barY + 2, mw, 6, 3); ctx.fill(); }
  text(ctx, `💧 ${Math.round(bed.moisture)}%`, r.x + 12, barY + 20, 10, '#2e4a20');
  if (bed.crop) text(ctx, cropDef(bed.crop).bestSeason === seasonOf(state).def.id ? '☀ in season' : '', r.x + r.w - 12, barY + 20, 10, '#b8860b', 'right');
}

function renderRightPanel(ctx, state, season, seasonDef) {
  const p = LAYOUT.rightPanel;
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  roundRect(ctx, p.x, p.y, p.w, p.h, 14); ctx.fill();
  ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 1.5; roundRect(ctx, p.x, p.y, p.w, p.h, 14); ctx.stroke();

  // Season calendar.
  text(ctx, `📅 ${season.def.name} Calendar`, p.x + 12, p.y + 24, 17, '#2e4a20', 'left', true);
  text(ctx, `Season ${season.index + 1} of 4 · Day ${season.dayInSeason} of ${10}`, p.x + 12, p.y + 44, 11, '#6b7a5a');
  const calX = p.x + 12;
  const calY = p.y + 56;
  const cellW = 29;
  const cellH = 44;
  for (let d = 1; d <= 10; d += 1) {
    const cx = calX + (d - 1) * cellW;
    const today = d === season.dayInSeason;
    const forecastWeather = state.forecast[d - 1] || 'sunny';
    ctx.fillStyle = today ? seasonDef.color : d < season.dayInSeason ? '#e8e4d8' : '#f6f2e6';
    roundRect(ctx, cx, calY, cellW - 3, cellH, 6); ctx.fill();
    if (today) { ctx.strokeStyle = '#2e4a20'; ctx.lineWidth = 2; roundRect(ctx, cx, calY, cellW - 3, cellH, 6); ctx.stroke(); }
    text(ctx, `${d}`, cx + (cellW - 3) / 2, calY + 12, 12, today ? '#fff' : '#2e4a20', 'center', true);
    text(ctx, weatherDef(forecastWeather).icon, cx + (cellW - 3) / 2, calY + 30, 13, '#2e4a20', 'center');
  }
  text(ctx, `Today: ${weatherDef(state.weather).name}${state.weather === 'rain' ? ' — rain waters every bed!' : ''}`, p.x + 12, calY + 60, 11, '#2e4a20');
  // Season progress bar.
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  roundRect(ctx, p.x + 12, calY + 72, p.w - 24, 8, 4); ctx.fill();
  ctx.fillStyle = seasonDef.color;
  roundRect(ctx, p.x + 12, calY + 72, ((p.w - 24) * season.dayInSeason) / 10, 8, 4); ctx.fill();
  const nextSeason = SEASONS[(season.index + 1) % 4];
  text(ctx, `Next season: ${nextSeason.name} in ${10 - season.dayInSeason + 1} day${10 - season.dayInSeason + 1 === 1 ? '' : 's'}`, p.x + 12, calY + 90, 11, '#6b7a5a');

  // Market order.
  const oy = p.y + 190;
  text(ctx, '📦 Market Order', p.x + 12, oy, 17, '#2e4a20', 'left', true);
  const order = orderProgress(state);
  if (order) {
    ctx.fillStyle = '#f6f2e6';
    roundRect(ctx, p.x + 12, oy + 12, p.w - 24, 64, 8); ctx.fill();
    ctx.fillStyle = order.color;
    ctx.beginPath(); ctx.arc(p.x + 30, oy + 44, 9, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${order.cropName} ×${order.count}`, p.x + 46, oy + 32, 14, '#2e4a20', 'left', true);
    text(ctx, order.done ? `✓ DONE — ${order.reward} coins earned` : `Deliver ${order.delivered}/${order.count} · reward ${order.reward} coins`, p.x + 46, oy + 52, 11, order.done ? '#5da83c' : '#6b7a5a', 'left', order.done);
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    roundRect(ctx, p.x + 24, oy + 62, p.w - 48, 8, 4); ctx.fill();
    ctx.fillStyle = order.done ? '#5da83c' : order.color;
    roundRect(ctx, p.x + 24, oy + 62, Math.max(4, ((p.w - 48) * order.delivered) / order.count), 8, 4); ctx.fill();
  }

  // Harvest basket.
  const hy = p.y + 292;
  text(ctx, '🧺 Harvest Basket', p.x + 12, hy, 17, '#2e4a20', 'left', true);
  const basket = basketValue(state);
  let rowY = hy + 16;
  let anyHarvest = false;
  CROPS.forEach((crop) => {
    const n = state.harvest[crop.id] ?? 0;
    if (n <= 0) return;
    anyHarvest = true;
    ctx.fillStyle = crop.color;
    ctx.beginPath(); ctx.arc(p.x + 22, rowY + 8, 7, 0, Math.PI * 2); ctx.fill();
    text(ctx, `${crop.name} ×${n}`, p.x + 36, rowY + 8, 13, '#2e4a20');
    text(ctx, `${n * crop.sell}c`, p.x + p.w - 14, rowY + 8, 13, '#2e4a20', 'right', true);
    rowY += 22;
  });
  if (!anyHarvest) text(ctx, 'Nothing harvested yet —', p.x + 12, rowY + 8, 12, '#6b7a5a');
  if (!anyHarvest) text(ctx, 'pick a READY crop with the basket.', p.x + 12, rowY + 24, 12, '#6b7a5a');
  if (anyHarvest) rowY += 4;
  const sell = { x: p.x + 12, y: rowY + 8, w: p.w - 24, h: 34 };
  LAYOUT.sellBtn = sell;
  ctx.fillStyle = basket.count > 0 ? '#5da83c' : '#b9b9a8';
  roundRect(ctx, sell.x, sell.y, sell.w, sell.h, 8); ctx.fill();
  text(ctx, basket.count > 0 ? `Sell harvest — ${basket.value} coins` : 'Sell harvest (empty)', sell.x + sell.w / 2, sell.y + sell.h / 2 + 1, 14, '#fff', 'center', true);
  text(ctx, 'Unsold harvest sells itself overnight.', p.x + 12, sell.y + 48, 11, '#6b7a5a');

  // Garden score.
  const sy = p.y + 540;
  ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(p.x + 12, sy - 8); ctx.lineTo(p.x + p.w - 12, sy - 8); ctx.stroke();
  text(ctx, `💰 Total earned: ${state.totalEarned} coins`, p.x + 12, sy + 10, 13, '#2e4a20');
  text(ctx, `📦 Orders completed: ${state.ordersDone}`, p.x + 12, sy + 30, 13, '#2e4a20');
}

function renderBottomBar(ctx, state) {
  const b = LAYOUT.bottomBar;
  ctx.fillStyle = 'rgba(46,74,32,0.92)';
  ctx.fillRect(b.x, b.y, b.w, b.h);
  const tool = TOOLS.find((t) => t.id === state.tool);
  text(ctx, state.message, 16, b.y + 18, 14, '#fff');
  text(ctx, `Tool: ${tool.name} — ${tool.hint} · Click a bed to use it · Press Enter or 🌙 End Day to sleep`, 16, b.y + 40, 12, '#c8e0b0');
}

function renderCursorTool(ctx, state) {
  if (!state.mouse.inside) return;
  const { x, y } = state.mouse;
  if (state.tool === 'water' && bedAt(x, y) >= 0) {
    // A white halo so the can reads clearly against the bed behind it.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath(); ctx.arc(x + 8, y - 16, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3f8fbf'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x + 8, y - 16, 26, 0, Math.PI * 2); ctx.stroke();
    drawWateringCan(ctx, x + 8, y - 16, 30, 0.5);
    // Droplets falling from the spout.
    ctx.fillStyle = 'rgba(63,143,191,0.9)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 22 + i * 6, y + 6 + i * 8, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (state.tool === 'seeds') {
    const def = cropDef(state.selectedCrop);
    ctx.fillStyle = def.color;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🌱', x, y + 3);
  }
}

function renderFlashes(ctx, state) {
  for (const f of state.flash) {
    const alpha = Math.max(0, 1 - f.age / 90);
    ctx.globalAlpha = alpha;
    text(ctx, f.text, f.x, f.y - f.age * 0.4, 15, f.color, 'center', true);
    ctx.globalAlpha = 1;
  }
}

function renderDayEnd(ctx, state) {
  const m = LAYOUT.dayEndModal;
  ctx.fillStyle = 'rgba(20,30,15,0.55)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.fillStyle = '#fffdf2';
  roundRect(ctx, m.x, m.y, m.w, m.h, 16); ctx.fill();
  ctx.strokeStyle = '#b8a888'; ctx.lineWidth = 2; roundRect(ctx, m.x, m.y, m.w, m.h, 16); ctx.stroke();
  const s = state.daySummary;
  text(ctx, `🌙 Day ${s.day - 1} ends — Day ${s.day} begins`, m.x + m.w / 2, m.y + 34, 20, '#2e4a20', 'center', true);
  text(ctx, `${s.season} · ${weatherDef(s.weather).name}`, m.x + m.w / 2, m.y + 60, 14, '#6b7a5a', 'center');
  let y = m.y + 96;
  for (const line of s.lines) {
    text(ctx, '•  ' + line, m.x + 28, y, 14, '#2e4a20');
    y += 26;
  }
  const c = LAYOUT.continueBtn;
  ctx.fillStyle = '#5da83c';
  roundRect(ctx, c.x, c.y, c.w, c.h, 10); ctx.fill();
  text(ctx, 'Start Day ' + s.day + '  →', c.x + c.w / 2, c.y + c.h / 2 + 1, 15, '#fff', 'center', true);
}
