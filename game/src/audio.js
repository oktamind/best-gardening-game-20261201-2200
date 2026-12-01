// Sunpatch Garden — sound.
// One file, one job: tiny synthesised effects through the Web Audio API.
// No audio files, no network; the AudioContext starts on the first gesture.

let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx && ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

function blip(freq, duration, type, volume, slideTo) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration);
}

export const sfx = {
  plant() { blip(320, 0.12, 'sine', 0.12, 520); },
  water() { blip(900, 0.25, 'sine', 0.07, 420); blip(1200, 0.2, 'sine', 0.05, 600); },
  hoe() { blip(180, 0.1, 'square', 0.06, 120); },
  harvest() { blip(523, 0.1, 'triangle', 0.12); setTimeout(() => blip(659, 0.1, 'triangle', 0.12), 90); setTimeout(() => blip(784, 0.16, 'triangle', 0.12), 180); },
  coin() { blip(988, 0.08, 'square', 0.06); setTimeout(() => blip(1319, 0.14, 'square', 0.06), 80); },
  error() { blip(160, 0.15, 'sawtooth', 0.05, 110); },
  dayEnd() { blip(392, 0.2, 'sine', 0.1, 330); setTimeout(() => blip(330, 0.25, 'sine', 0.1, 262), 180); },
};

// Wire sounds to the game by wrapping the garden actions: main.js calls
// sfxFor(tool, did) after applyTool returns.
export function sfxFor(tool, did) {
  if (!did) { sfx.error(); return; }
  if (tool === 'seeds') sfx.plant();
  else if (tool === 'water') sfx.water();
  else if (tool === 'hoe') sfx.hoe();
  else if (tool === 'compost') sfx.plant();
  else if (tool === 'harvest') sfx.harvest();
}
