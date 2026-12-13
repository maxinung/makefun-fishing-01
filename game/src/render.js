// Ember Cove — painting the cove.
// Pure drawing: main.js owns the state, this file only looks at it.
// The sky, sun and water all follow the in-game clock, so dawn and
// dusk feel different from midday without any image assets.

import { drawFish } from './fish-art.js';

export const W = 960;
export const H = 700;
export const SURFACE = 304;            // waterline y
export const HAND = { x: 176, y: 232 }; // where the rod is gripped
export const castX = (power) => 308 + power * 592;   // power 0..1 -> landing x
export const powerAtX = (x) => (x - 308) / 592;

// Sky keyframes across the fishing day: [hour, top, horizon, waterTop, waterDeep, sun]
const SKY_KEYS = [
  [6.0,  '#3d4a7a', '#f2a56b', '#2e6b7e', '#173f52', '#ffb26b'],
  [7.5,  '#6fa8c9', '#f7d9a8', '#3a8a9c', '#1d5568', '#ffd98a'],
  [10.0, '#5db3dd', '#cdeef5', '#35a3b5', '#1a6a80', '#fff3b0'],
  [14.0, '#4fa8d8', '#d8f0ee', '#2f9db0', '#17637a', '#fff3b0'],
  [17.0, '#5d8fc4', '#f7cf96', '#2e7f96', '#1a4f66', '#ffcf7a'],
  [18.6, '#4a4478', '#f2824e', '#275e78', '#14384e', '#ff9a4e'],
  [20.0, '#232a52', '#8a5a72', '#1b4258', '#0e2a3c', '#e8e4f0'],
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
export function paletteAt(hour) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && hour > SKY_KEYS[i + 1][0]) i++;
  const a = SKY_KEYS[i], b = SKY_KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (hour - a[0]) / (b[0] - a[0])));
  return {
    top: mix(a[1], b[1], t), horizon: mix(a[2], b[2], t),
    waterTop: mix(a[3], b[3], t), waterDeep: mix(a[4], b[4], t),
    sun: mix(a[5], b[5], t),
  };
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

function drawSky(ctx, v, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, SURFACE);
  g.addColorStop(0, pal.top);
  g.addColorStop(1, pal.horizon);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, SURFACE);

  // Sun arcs across the day; at dusk it sinks into the channel.
  const dayT = (v.hour - 6) / 14;
  const sunX = 140 + dayT * 700;
  const sunY = SURFACE - 34 - Math.sin(Math.min(1, Math.max(0, dayT)) * Math.PI) * 205;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, 'rgba(255,225,160,0.85)');
  glow.addColorStop(1, 'rgba(255,225,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Clouds drift; rain days go grey and heavy.
  ctx.fillStyle = v.weather === 'rain' ? 'rgba(90,105,120,0.75)' : 'rgba(255,252,244,0.88)';
  for (const c of v.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.r * 1.7, c.r * 0.52, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x - c.r * 0.8, c.y + c.r * 0.16, c.r, c.r * 0.42, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + c.r * 0.85, c.y + c.r * 0.14, c.r * 1.05, c.r * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Far headlands, two ridges deep.
  ctx.fillStyle = 'rgba(46,84,104,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, SURFACE);
  ctx.quadraticCurveTo(180, 196, 380, 262);
  ctx.quadraticCurveTo(560, 214, 760, 258);
  ctx.quadraticCurveTo(880, 226, W, 252);
  ctx.lineTo(W, SURFACE);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(30,66,84,0.8)';
  ctx.beginPath();
  ctx.moveTo(430, SURFACE);
  ctx.quadraticCurveTo(600, 238, 780, 276);
  ctx.quadraticCurveTo(890, 252, W, 278);
  ctx.lineTo(W, SURFACE);
  ctx.closePath();
  ctx.fill();

  // The little lighthouse on the far point, lit from dusk.
  const lx = 856, ly = 252;
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly); ctx.lineTo(lx - 7, ly - 52); ctx.lineTo(lx + 7, ly - 52); ctx.lineTo(lx + 11, ly);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c94f2e';
  ctx.fillRect(lx - 9, ly - 38, 18, 10);
  ctx.fillRect(lx - 8, ly - 20, 16, 9);
  ctx.fillStyle = '#26343e';
  ctx.fillRect(lx - 8, ly - 62, 16, 11);
  ctx.beginPath();
  ctx.moveTo(lx - 11, ly - 62); ctx.lineTo(lx, ly - 74); ctx.lineTo(lx + 11, ly - 62);
  ctx.closePath(); ctx.fill();
  if (v.hour > 17.6 || v.hour < 7) {
    const beam = ctx.createRadialGradient(lx, ly - 57, 2, lx, ly - 57, 60);
    beam.addColorStop(0, 'rgba(255,236,170,0.95)');
    beam.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(lx - 62, ly - 119, 124, 124);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(lx, ly - 57, 5, 0, Math.PI * 2); ctx.fill();
  }

  // Gulls.
  ctx.strokeStyle = 'rgba(30,50,64,0.75)';
  ctx.lineWidth = 2.4;
  for (const bird of v.birds) {
    const flap = Math.sin(v.time * 7 + bird.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(bird.x - 13, bird.y + flap);
    ctx.quadraticCurveTo(bird.x - 4, bird.y - 5, bird.x, bird.y);
    ctx.quadraticCurveTo(bird.x + 4, bird.y - 5, bird.x + 13, bird.y + flap);
    ctx.stroke();
  }
}

function drawPier(ctx, v) {
  // Posts going down into the water.
  ctx.fillStyle = '#5a4030';
  for (const px of [26, 96, 166, 226]) ctx.fillRect(px, SURFACE - 6, 15, 150);
  ctx.fillStyle = 'rgba(40,26,18,0.55)';
  for (const px of [26, 96, 166, 226]) ctx.fillRect(px + 10, SURFACE - 6, 5, 150);

  // Deck planks with gaps and nail heads.
  const deckY = SURFACE - 16;
  for (let i = 0; i < 9; i++) {
    const x = -6 + i * 30;
    ctx.fillStyle = i % 2 ? '#8a6440' : '#966f47';
    ctx.fillRect(x, deckY, 27, 15);
    ctx.fillStyle = 'rgba(60,40,22,0.5)';
    ctx.fillRect(x, deckY + 12, 27, 3);
    ctx.beginPath();
    ctx.arc(x + 6, deckY + 7, 1.8, 0, Math.PI * 2);
    ctx.arc(x + 21, deckY + 7, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#6e4f30';
  ctx.fillRect(0, deckY + 15, 262, 7);

  // A crate, a lantern, and the creel basket beside the angler.
  ctx.fillStyle = '#a97c4c';
  ctx.fillRect(28, deckY - 34, 42, 34);
  ctx.strokeStyle = '#6e4f30'; ctx.lineWidth = 3;
  ctx.strokeRect(28, deckY - 34, 42, 34);
  ctx.beginPath();
  ctx.moveTo(28, deckY - 34); ctx.lineTo(70, deckY);
  ctx.moveTo(70, deckY - 34); ctx.lineTo(28, deckY);
  ctx.stroke();

  const lanternLit = v.hour > 17.4 || v.hour < 7.2;
  ctx.fillStyle = '#26343e';
  ctx.fillRect(88, deckY - 30, 16, 30);
  ctx.fillStyle = lanternLit ? '#ffd98a' : '#b9cdd4';
  ctx.fillRect(91, deckY - 25, 10, 18);
  if (lanternLit) {
    const g = ctx.createRadialGradient(96, deckY - 16, 2, 96, deckY - 16, 52);
    g.addColorStop(0, 'rgba(255,214,130,0.55)');
    g.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = g;
    ctx.fillRect(40, deckY - 72, 112, 112);
  }

  // Creel: woven basket that fills as the day goes well.
  ctx.fillStyle = '#b98a52';
  ctx.beginPath();
  ctx.moveTo(216, deckY - 26); ctx.lineTo(254, deckY - 26);
  ctx.lineTo(248, deckY); ctx.lineTo(222, deckY);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(110,79,48,0.8)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(216 + i * 2, deckY - 26 + i * 7);
    ctx.lineTo(254 - i * 2, deckY - 26 + i * 7);
    ctx.stroke();
  }
  if (v.creelCount > 0) {
    ctx.fillStyle = '#7fb8c9';
    for (let i = 0; i < Math.min(4, v.creelCount); i++) {
      ctx.save();
      ctx.translate(226 + i * 7, deckY - 28 - (i % 2) * 4);
      ctx.rotate(-0.7 + i * 0.3);
      ctx.beginPath();
      ctx.moveTo(0, 0); ctx.lineTo(16, -5); ctx.lineTo(16, 5);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }
}

export function rodTip(v) {
  // Rod angle follows the phase: cocked back to charge, high to fight.
  let angle = -0.62;                       // resting, tip up-right
  if (v.phase === 'charging') angle = -0.62 - v.power * 0.55;
  if (v.phase === 'casting') angle = -0.2 + v.castT * 0.5;
  if (v.phase === 'reeling') angle = -0.95 + Math.sin(v.time * 9) * 0.03;
  if (v.phase === 'bite') angle = -1.05;
  const len = 196;
  const bend = v.phase === 'reeling' ? v.tension / 100 * 46 : v.phase === 'charging' ? v.power * 22 : 6;
  return {
    x: HAND.x + Math.cos(angle) * len,
    y: HAND.y + Math.sin(angle) * len + bend,
    angle, bend,
  };
}

function drawAngler(ctx, v) {
  const deckY = SURFACE - 16;
  const lean = v.phase === 'reeling' ? -7 : v.phase === 'charging' ? -v.power * 6 : 0;
  const bob = Math.sin(v.time * 1.8) * 1.6;
  const hipX = 158 + lean, hipY = deckY - 52 + bob;
  const shoulderX = hipX + 6, shoulderY = hipY - 46;

  // Legs and boots.
  ctx.strokeStyle = '#33475c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hipX - 4, hipY); ctx.lineTo(148, deckY - 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 6, hipY); ctx.lineTo(176, deckY - 8); ctx.stroke();
  ctx.fillStyle = '#26343e';
  ctx.fillRect(136, deckY - 10, 24, 10);
  ctx.fillRect(166, deckY - 10, 26, 10);

  // Ember coat.
  ctx.fillStyle = '#d95f22';
  ctx.beginPath();
  ctx.moveTo(hipX - 17, hipY + 8);
  ctx.quadraticCurveTo(shoulderX - 16, shoulderY + 6, shoulderX - 8, shoulderY - 8);
  ctx.lineTo(shoulderX + 15, shoulderY - 6);
  ctx.quadraticCurveTo(hipX + 19, hipY - 8, hipX + 17, hipY + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b34d12';
  ctx.fillRect(hipX - 16, hipY - 2, 33, 7);          // belt
  ctx.fillStyle = '#f2b33d';
  ctx.fillRect(hipX - 3, hipY - 2, 8, 7);            // buckle

  // Head, hat, scarf.
  const headX = shoulderX + 4, headY = shoulderY - 26;
  ctx.fillStyle = '#f0bd8e';
  ctx.beginPath(); ctx.arc(headX, headY, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2c4a5a';
  ctx.beginPath();
  ctx.ellipse(headX, headY - 9, 24, 6, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX - 1, headY - 10, 14, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#f2b33d';
  ctx.fillRect(headX - 14, headY - 13, 27, 5);
  ctx.fillStyle = '#26343e';
  ctx.beginPath(); ctx.arc(headX + 8, headY - 1, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a85f36'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(headX + 7, headY + 6, 5, 0.2, 1.7); ctx.stroke();
  ctx.fillStyle = '#1d7a8c';
  ctx.fillRect(shoulderX - 6, shoulderY - 12, 24, 9);

  // Arms to the grip; the far arm winds the reel while fighting.
  const wind = v.phase === 'reeling' && v.reeling ? Math.sin(v.time * 16) * 7 : 0;
  ctx.strokeStyle = '#c4521a'; ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 4);
  ctx.quadraticCurveTo(HAND.x - 16, HAND.y + 16, HAND.x, HAND.y);
  ctx.stroke();
  ctx.strokeStyle = '#d95f22';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 8);
  ctx.quadraticCurveTo(HAND.x - 30, HAND.y + 30 + wind, HAND.x - 14, HAND.y + 14 + wind);
  ctx.stroke();
  ctx.fillStyle = '#f0bd8e';
  ctx.beginPath(); ctx.arc(HAND.x, HAND.y, 6.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(HAND.x - 14, HAND.y + 14 + wind, 6, 0, Math.PI * 2); ctx.fill();

  // The rod itself, bending under load, reel drum at the grip.
  const tip = rodTip(v);
  const midX = HAND.x + Math.cos(tip.angle) * 108;
  const midY = HAND.y + Math.sin(tip.angle) * 108 + tip.bend * 0.35;
  ctx.strokeStyle = '#4c3823'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(HAND.x - Math.cos(tip.angle) * 26, HAND.y - Math.sin(tip.angle) * 26);
  ctx.lineTo(HAND.x, HAND.y);
  ctx.stroke();
  ctx.strokeStyle = '#7a5a34'; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(HAND.x, HAND.y);
  ctx.quadraticCurveTo(midX, midY, tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = '#26343e';
  ctx.beginPath(); ctx.arc(HAND.x - 8, HAND.y + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2b33d';
  ctx.beginPath(); ctx.arc(HAND.x - 8, HAND.y + 13, 3.6, 0, Math.PI * 2); ctx.fill();
  return tip;
}

function drawWater(ctx, v, pal) {
  const g = ctx.createLinearGradient(0, SURFACE, 0, H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, SURFACE, W, H - SURFACE);

  // Sun glitter path on the surface.
  const dayT = (v.hour - 6) / 14;
  const sunX = 140 + dayT * 700;
  ctx.fillStyle = 'rgba(255,233,168,0.20)';
  for (let i = 0; i < 26; i++) {
    const y = SURFACE + 8 + i * 12;
    const spread = 14 + i * 5;
    const wob = Math.sin(v.time * 2.4 + i * 1.7) * 16;
    ctx.fillRect(sunX - spread / 2 + wob, y, spread, 3);
  }

  // Light shafts slanting into the deep.
  ctx.fillStyle = 'rgba(255,246,210,0.07)';
  for (let i = 0; i < 5; i++) {
    const x = 330 + i * 140 + Math.sin(v.time * 0.4 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE);
    ctx.lineTo(x + 46, SURFACE);
    ctx.lineTo(x - 30, H);
    ctx.lineTo(x - 96, H);
    ctx.closePath();
    ctx.fill();
  }

  // Sandy floor, rising in the shallows, dropping into the channel.
  ctx.fillStyle = 'rgba(214,188,138,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 622);
  ctx.quadraticCurveTo(300, 590, 520, 628);
  ctx.quadraticCurveTo(760, 664, W, 680);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(160,130,88,0.55)';
  for (let i = 0; i < 22; i++) {
    const x = (i * 173) % W;
    const y = 628 + ((i * 57) % 58);
    ctx.beginPath();
    ctx.ellipse(x, y, 16 + (i % 4) * 7, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rocks and the kelp forest in the middle ground.
  ctx.fillStyle = 'rgba(52,74,84,0.9)';
  for (const [rx, ry, rr] of [[420, 640, 34], [470, 654, 24], [820, 666, 40], [300, 628, 20]]) {
    ctx.beginPath();
    ctx.ellipse(rx, ry, rr, rr * 0.55, 0, Math.PI, 0);
    ctx.fill();
  }
  for (let i = 0; i < 9; i++) {
    const kx = 520 + i * 26 + (i % 3) * 7;
    const tall = 120 + ((i * 53) % 90);
    const sway = Math.sin(v.time * 1.1 + i * 1.3) * 13;
    ctx.strokeStyle = i % 2 ? 'rgba(28,110,80,0.85)' : 'rgba(20,92,66,0.9)';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(kx, 658);
    ctx.quadraticCurveTo(kx + sway * 0.4, 658 - tall * 0.55, kx + sway, 658 - tall);
    ctx.stroke();
    ctx.fillStyle = 'rgba(52,150,104,0.85)';
    for (let j = 0; j < 4; j++) {
      const ly = 658 - tall * (0.3 + j * 0.18);
      const lx = kx + sway * (0.3 + j * 0.18) + (j % 2 ? 11 : -11);
      ctx.beginPath();
      ctx.ellipse(lx, ly, 13, 5, j % 2 ? -0.6 : 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Reeds at the pier edge.
  ctx.strokeStyle = 'rgba(40,110,80,0.9)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    const rx = 268 + i * 9;
    const sway = Math.sin(v.time * 1.6 + i) * 5;
    ctx.beginPath();
    ctx.moveTo(rx, SURFACE + 46);
    ctx.quadraticCurveTo(rx + sway * 0.4, SURFACE - 18, rx + sway, SURFACE - 44 - (i % 3) * 9);
    ctx.stroke();
  }

  // Ambient fish: silhouettes going about their business.
  for (const f of v.ambient) {
    ctx.globalAlpha = 0.36;
    drawFish(ctx, f.sp, f.x, f.y, f.len, f.dir, v.time * f.speed + f.phase, 'rgba(16,48,64,0.85)');
    ctx.globalAlpha = 1;
  }

  // The chosen spot glows on the surface so aim reads at a glance.
  if (v.phase === 'idle' || v.phase === 'charging') {
    const [lo, hi] = v.spotZone;
    const x0 = castX(lo), x1 = castX(hi);
    ctx.fillStyle = 'rgba(255,217,138,0.20)';
    ctx.fillRect(x0, SURFACE, x1 - x0, H - SURFACE);
    ctx.strokeStyle = 'rgba(255,217,138,0.75)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.moveTo(x0, SURFACE); ctx.lineTo(x0, H - 18);
    ctx.moveTo(x1, SURFACE); ctx.lineTo(x1, H - 18);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,240,205,0.95)';
    ctx.font = '800 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(v.spotName.toUpperCase(), (x0 + x1) / 2, SURFACE + 26);
  }

  // Surface wavelets.
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 8) {
    const y = SURFACE + Math.sin(x * 0.045 + v.time * 2.6) * 2.6
      + (v.weather === 'breeze' ? Math.sin(x * 0.11 - v.time * 5) * 2 : 0);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  for (let row = 0; row < 3; row++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const y = SURFACE + 16 + row * 22 + Math.sin(x * 0.03 + v.time * (1.6 + row * 0.4) + row * 2) * 2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Ripples where things touch the water.
  for (const r of v.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${Math.max(0, r.alpha)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(r.x, SURFACE + 3, r.r, r.r * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLineAndBobber(ctx, v, tip) {
  const target = v.lineTarget;
  if (!target) return;
  const taut = v.phase === 'reeling' || v.phase === 'bite';
  const sag = taut ? 4 : 46;
  const midX = (tip.x + target.x) / 2;
  const midY = Math.max(tip.y, target.y) + sag;
  const danger = v.phase === 'reeling' && v.tension > v.lineSafe;
  ctx.strokeStyle = danger ? '#e33f1e' : 'rgba(250,250,240,0.92)';
  ctx.lineWidth = danger ? 3 : 2;
  ctx.beginPath();
  ctx.moveTo(tip.x, tip.y);
  if (v.phase === 'reeling' && v.fishRunning) {
    // A running fish makes the line sing: draw the vibration.
    const steps = 26;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = (1 - t) * (1 - t) * tip.x + 2 * (1 - t) * t * midX + t * t * target.x;
      const y = (1 - t) * (1 - t) * tip.y + 2 * (1 - t) * t * midY + t * t * target.y
        + Math.sin(t * 40 + v.time * 60) * 2.4 * Math.sin(t * Math.PI);
      ctx.lineTo(x, y);
    }
  } else if (taut) {
    ctx.lineTo(target.x, target.y);
  } else {
    ctx.quadraticCurveTo(midX, midY, target.x, target.y);
  }
  ctx.stroke();

  if (v.bobberVisible) {
    const b = v.bobber;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.sin(v.time * 3) * 0.14 + (v.phase === 'bite' ? Math.sin(v.time * 30) * 0.2 : 0));
    ctx.fillStyle = '#f4ead8';
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d93b1e';
    ctx.beginPath(); ctx.arc(0, 0, 10, Math.PI, 0); ctx.fill();
    ctx.fillRect(-2, -19, 4, 11);
    ctx.fillStyle = '#f2b33d';
    ctx.beginPath(); ctx.arc(0, -20, 4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,44,56,0.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
}

function meter(ctx, x, y, w, label, frac, color, markerFrac = null, markerLabel = '') {
  ctx.fillStyle = 'rgba(8,34,44,0.82)';
  roundRect(ctx, x - 12, y - 30, w + 24, 58, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,217,138,0.55)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.fillStyle = '#ffe9bd';
  ctx.font = '800 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 9);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  roundRect(ctx, x, y, w, 16, 8);
  ctx.fill();
  ctx.fillStyle = color;
  const fw = Math.max(0, Math.min(1, frac)) * w;
  if (fw > 4) { roundRect(ctx, x, y, fw, 16, 8); ctx.fill(); }
  if (markerFrac !== null) {
    const mx = x + Math.min(1, markerFrac) * w;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(mx - 2, y - 5, 4, 26);
    ctx.font = '700 11px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(markerLabel, mx, y + 32);
  }
}

function drawOverlays(ctx, v) {
  if (v.phase === 'charging') {
    const inZone = v.power >= v.spotZone[0] && v.power <= v.spotZone[1];
    meter(ctx, 300, H - 64, 360,
      inZone ? `CAST POWER — landing in ${v.spotName}` : 'CAST POWER — outside the spot!',
      v.power, inZone ? '#57c785' : '#e8a33d', v.spotZone[1], 'spot edge');
    ctx.fillStyle = 'rgba(255,240,205,0.95)';
    ctx.font = '700 14px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('let go to throw', 480, H - 18);
  }
  if (v.phase === 'reeling') {
    const danger = v.tension > v.lineSafe;
    meter(ctx, 96, H - 64, 330,
      danger ? 'LINE TENSION — EASE OFF!' : v.fishRunning ? 'LINE TENSION — it runs!' : 'LINE TENSION',
      v.tension / 100, danger ? '#e33f1e' : v.tension > v.lineSafe * 0.75 ? '#e8a33d' : '#57c785',
      v.lineSafe / 100, 'safe');
    meter(ctx, 520, H - 64, 330,
      `DISTANCE ${Math.max(0, v.distance).toFixed(1)} m`,
      1 - v.distance / v.startDistance, '#4fb3d9');
  }
  if (v.phase === 'bite') {
    const pulse = 1 + Math.sin(v.time * 18) * 0.12;
    ctx.save();
    ctx.translate(v.bobber.x, v.bobber.y - 64);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#d93b1e';
    ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#fff3df'; ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = '#fff3df';
    ctx.font = '900 40px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', 0, 14);
    ctx.restore();
    ctx.fillStyle = '#fff3df';
    ctx.font = '900 25px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 6;
    ctx.fillText('STRIKE!  Space / click', 480, 66);
    ctx.shadowBlur = 0;
  }
  if (v.phase === 'waiting' || v.phase === 'nibble') {
    ctx.fillStyle = 'rgba(255,243,223,0.92)';
    ctx.font = '700 17px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 5;
    ctx.fillText(v.phase === 'nibble' ? '…a nibble. Not yet. Wait for the plunge.' : 'Watch the bobber…', 560, 58);
    ctx.shadowBlur = 0;
  }
  // Rain streaks over everything.
  if (v.weather === 'rain') {
    ctx.strokeStyle = 'rgba(200,225,240,0.5)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    for (let i = 0; i < 90; i++) {
      const x = ((i * 137 + v.time * 260) % (W + 60)) - 30;
      const y = (i * 89 + v.time * 620) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
  // Splash particles.
  for (const p of v.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
    ctx.fillStyle = p.kind === 'spark' ? '#ffd98a' : '#eaf7fb';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, v) {
  const pal = paletteAt(v.hour);
  drawSky(ctx, v, pal);
  drawWater(ctx, v, pal);
  drawPier(ctx, v);

  // The hooked fish, thrashing where the line meets the water.
  if (v.hooked) {
    const h = v.hooked;
    drawFish(ctx, h.sp, h.x, h.y, h.len, h.dir, v.time * (h.running ? 3.2 : 1.7), null);
  }

  const tip = drawAngler(ctx, v);
  drawLineAndBobber(ctx, v, tip);
  drawOverlays(ctx, v);
}
