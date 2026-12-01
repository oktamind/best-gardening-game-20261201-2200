// Sunpatch Garden — entry point.
// One file, one job: start the game loop, wire input, and run the
// deterministic ?shot= scenes for screenshots.

import { CANVAS_HEIGHT, CANVAS_WIDTH } from './config.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';
import { newGame } from './state.js';

const canvas = document.getElementById('game');
// The backing store is the game's fixed 1280x720; CSS scales it to the window.
// Set this FIRST: resizing a canvas clears it.
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seedParam = Number(params.get('seed') || '20261201');

if (shotName) {
  // Screenshot mode: a fixed scene, rendered once, then signal readiness.
  const state = stageShot(shotName);
  render(ctx, state, 1200);
  window.__shotReady = true;
} else {
  const state = newGame(seedParam);
  attachInput(canvas, state);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(now - last, 100);
    last = now;
    state.messageAge += dt;
    for (const f of state.flash) f.age += dt / 16;
    state.flash = state.flash.filter((f) => f.age < 90);
    render(ctx, state, now);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
