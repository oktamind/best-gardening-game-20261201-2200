// Sunpatch Garden — plant art.
// One file, one job: draw every crop at every growth stage on the canvas.
// All art is vector shapes drawn in code — no image files, no network.

import { cropDef } from './garden.js';

// Draw a plant of `cropId` at growth stage 0..3, centred at (cx, baseY),
// with `size` the bed's half-width. Stage 0 is a sprout, 3 is a mature plant.
export function drawPlant(ctx, cropId, stage, cx, baseY, size) {
  const def = cropDef(cropId);
  const s = Math.floor(stage);
  ctx.save();
  ctx.translate(cx, baseY);

  if (s === 0) {
    // Sprout: two small leaves on a short stem.
    ctx.strokeStyle = '#3f7a2a';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -size * 0.22); ctx.stroke();
    leaf(ctx, -size * 0.14, -size * 0.2, -0.7, size * 0.16, '#6fbf4a');
    leaf(ctx, size * 0.14, -size * 0.2, 0.7, size * 0.16, '#7ccb55');
    ctx.restore();
    return;
  }

  const height = size * (0.45 + s * 0.28);
  // Stem.
  ctx.strokeStyle = '#3f7a2a';
  ctx.lineWidth = Math.max(3, size * 0.07);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(size * 0.08, -height * 0.6, 0, -height); ctx.stroke();

  if (cropId === 'lettuce') {
    // A leafy head: overlapping circles that widen with the stage.
    const r = size * (0.28 + s * 0.12);
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.fillStyle = i % 2 ? '#5da83c' : '#7ccb55';
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.45, -height * 0.55 + Math.sin(a) * r * 0.35, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8fd45e';
    ctx.beginPath(); ctx.arc(0, -height * 0.6, r * 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (cropId === 'carrot') {
    // Feathery green top; the orange root shows at maturity.
    for (let i = -2; i <= 2; i += 1) {
      leaf(ctx, i * size * 0.1, -height * 0.75, i * 0.45, size * 0.3, i % 2 ? '#4e9a33' : '#6fbf4a');
    }
    if (s >= 2) {
      ctx.fillStyle = '#f08c3a';
      ctx.beginPath();
      ctx.moveTo(-size * 0.16, -size * 0.05);
      ctx.quadraticCurveTo(0, size * 0.45, size * 0.02, size * 0.3);
      ctx.quadraticCurveTo(size * 0.2, size * 0.05, size * 0.16, -size * 0.05);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e07b2e';
      ctx.fillRect(-size * 0.1, -size * 0.04, size * 0.2, size * 0.05);
    }
  } else if (cropId === 'sunflower') {
    // Tall stem, big golden head with a dark centre.
    leaf(ctx, -size * 0.2, -height * 0.45, -0.9, size * 0.28, '#4e9a33');
    leaf(ctx, size * 0.2, -height * 0.55, 0.9, size * 0.28, '#6fbf4a');
    const r = size * (0.3 + s * 0.12);
    ctx.fillStyle = '#ffd94d';
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * r, -height + Math.sin(a) * r * 0.7, r * 0.42, r * 0.18, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#6b4a1f';
    ctx.beginPath(); ctx.arc(0, -height, r * 0.55, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a5f2a';
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.28, -height + Math.sin(a) * r * 0.28, r * 0.09, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Tomato / strawberry / pumpkin: bushy leaves, then fruit that grows with the stage.
    leaf(ctx, -size * 0.24, -height * 0.4, -0.8, size * 0.3, '#3f7a2a');
    leaf(ctx, size * 0.24, -height * 0.5, 0.8, size * 0.3, '#4e9a33');
    leaf(ctx, 0, -height * 0.35, 0.15, size * 0.3, '#5da83c');
    if (s >= 1) {
      const fruitCount = s === 1 ? 1 : s === 2 ? 3 : 5;
      const fruitR = size * (0.1 + s * 0.05);
      const spots = [[-0.3, -0.45], [0.28, -0.6], [0, -0.3], [-0.12, -0.75], [0.32, -0.32]];
      for (let i = 0; i < fruitCount; i += 1) {
        const [fx, fy] = spots[i];
        ctx.fillStyle = def.fruit;
        ctx.beginPath();
        if (cropId === 'pumpkin' && s >= 3) {
          ctx.ellipse(fx * size * 2, fy * height, fruitR * 1.4, fruitR * 1.1, 0, 0, Math.PI * 2);
        } else if (cropId === 'strawberry') {
          ctx.moveTo(fx * size * 2, fy * height - fruitR);
          ctx.quadraticCurveTo(fx * size * 2 + fruitR, fy * height + fruitR * 0.4, fx * size * 2, fy * height + fruitR * 1.1);
          ctx.quadraticCurveTo(fx * size * 2 - fruitR, fy * height + fruitR * 0.4, fx * size * 2, fy * height - fruitR);
        } else {
          ctx.arc(fx * size * 2, fy * height, fruitR, 0, Math.PI * 2);
        }
        ctx.fill();
        // Shine dot so fruit reads as ripe.
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath(); ctx.arc(fx * size * 2 - fruitR * 0.3, fy * height - fruitR * 0.3, fruitR * 0.22, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  ctx.restore();
}

// One leaf: an ellipse rotated by `angle`, centred at (x, y).
function leaf(ctx, x, y, angle, length, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -length * 0.5, length * 0.32, length * 0.55, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// A small watering can, drawn at (x, y) — used for the tool belt and the
// in-hand cursor. `angle` tilts the spout down when watering.
export function drawWateringCan(ctx, x, y, size, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  // Body.
  ctx.fillStyle = '#3f8fbf';
  ctx.beginPath();
  ctx.moveTo(-size * 0.5, -size * 0.2);
  ctx.lineTo(size * 0.3, -size * 0.2);
  ctx.lineTo(size * 0.45, size * 0.35);
  ctx.lineTo(-size * 0.45, size * 0.35);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2f6f9f';
  ctx.fillRect(-size * 0.5, -size * 0.2, size * 0.8, size * 0.12);
  // Spout.
  ctx.strokeStyle = '#3f8fbf';
  ctx.lineWidth = size * 0.16;
  ctx.beginPath(); ctx.moveTo(size * 0.3, -size * 0.05); ctx.lineTo(size * 0.85, -size * 0.45); ctx.stroke();
  // Rose (sprinkler head).
  ctx.fillStyle = '#2f6f9f';
  ctx.beginPath(); ctx.arc(size * 0.9, -size * 0.48, size * 0.16, 0, Math.PI * 2); ctx.fill();
  // Handle.
  ctx.strokeStyle = '#2f6f9f';
  ctx.lineWidth = size * 0.1;
  ctx.beginPath(); ctx.arc(-size * 0.55, size * 0.05, size * 0.32, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
  ctx.restore();
}

// A weed tuft, drawn on a bed that needs hoeing.
export function drawWeed(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#7a5c2e';
  ctx.lineWidth = 2;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(i * size * 0.12, 0);
    ctx.quadraticCurveTo(i * size * 0.22, -size * 0.5, i * size * 0.3, -size * (0.55 + Math.abs(i) * 0.08));
    ctx.stroke();
  }
  ctx.restore();
}
