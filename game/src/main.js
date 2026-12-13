// Ember Cove — One Day's Catch.
// The simulation: cast, wait, read the bobber, strike, and fight the
// fish in without snapping the line. Selling, gear and the journal
// turn one day's luck into the next day's chances.
//
// Controls: hold Space / mouse to charge a cast, release to throw;
// strike when the bobber plunges; hold to reel, ease off on a run.
// 1/2/3 pick a spot, L/B/J switch panels, M mutes.

import {
  SPOTS, SPECIES, WEATHERS, GEAR, phaseAt,
  ROD_REEL, ROD_CAST, LINE_SAFE, LURE_BITE, LURE_RARE,
  DAY_START, DAY_END, MINUTES_PER_SECOND,
} from './data.js';
import { drawScene, rodTip, castX, SURFACE, W, H } from './render.js';
import { sfx, toggleMute } from './audio.js';
import * as ui from './ui.js';

// A seed in the URL (?seed=1234) makes a day reproducible — handy for
// sharing a lucky morning. Without one, every visit is a new cove.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const seedParam = new URLSearchParams(location.search).get('seed');
const rng = mulberry32(seedParam ? Number(seedParam) : Math.floor(Math.random() * 1e9));
const rand = (lo, hi) => lo + rng() * (hi - lo);
const pick = (arr) => arr[Math.floor(rng() * arr.length)];

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');

const state = {
  day: 1,
  hour: DAY_START,
  weather: WEATHERS[0],
  coins: 40,
  creel: [],
  earnedToday: 0,
  gear: { rod: 0, line: 0, lure: 0 },
  journal: {},
  phase: 'idle',           // idle | charging | casting | waiting | nibble | bite | reeling | caught | dayend
  spot: 0,
  power: 0,
  powerDir: 1,
  castT: 0,
  castFrom: null,
  bobber: { x: 0, y: SURFACE },
  landingX: 0,
  actualSpot: 0,
  waitT: 0,
  biteAt: 0,
  nibbleAt: [],
  biteWindow: 0,
  hooked: null,            // { sp, kg } once a fish is on
  approacher: null,        // the shadow closing on the bobber
  distance: 0,
  startDistance: 1,
  tension: 0,
  fishRunning: false,
  fishTelegraph: false,
  runT: 0,
  restT: 0,
  reeling: false,
  caughtAt: 0,
  time: 0,
  particles: [],
  ripples: [],
  ambient: [],
  clouds: [],
  birds: [],
};
window.emberCove = state;  // for playtesting and curious anglers

function seedScenery() {
  state.ambient = [];
  const swimmers = SPECIES.filter((s) => s.pattern !== 'boot');
  for (let i = 0; i < 8; i++) {
    const sp = pick(swimmers);
    state.ambient.push({
      sp,
      x: rand(300, W - 40),
      y: rand(SURFACE + 70, H - 90),
      len: rand(38, 74),
      dir: rng() < 0.5 ? 1 : -1,
      speed: rand(0.7, 1.4),
      phase: rand(0, 6),
    });
  }
  state.clouds = Array.from({ length: 5 }, () => ({
    x: rand(0, W), y: rand(34, 130), r: rand(26, 52), drift: rand(3, 9),
  }));
  state.birds = Array.from({ length: 3 }, () => ({
    x: rand(0, W), y: rand(60, 170), phase: rand(0, 6), speed: rand(14, 26),
  }));
}

function splash(x, y, n = 16, kind = 'drop') {
  for (let i = 0; i < n; i++) {
    state.particles.push({
      x, y,
      vx: rand(-70, 70), vy: rand(-190, -40),
      life: rand(0.5, 1), size: rand(2, 4.6), kind,
    });
  }
}
function ripple(x, big = false) {
  state.ripples.push({ x, r: big ? 16 : 8, alpha: 0.75, grow: big ? 46 : 26 });
}

// Which species is sniffing the lure, given spot, hour and gear.
function rollFish(spotIndex) {
  const phase = phaseAt(state.hour).id;
  const rareMul = LURE_RARE[state.gear.lure];
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = sp.weights[spotIndex];
    if (sp.hours && sp.hours[phase]) w *= sp.hours[phase];
    if (sp.rarity === 'Rare' || sp.rarity === 'Legendary') w *= rareMul;
    total += w;
    return w;
  });
  let roll = rng() * total;
  let sp = SPECIES[0];
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) { sp = SPECIES[i]; break; }
  }
  // Weight skews small; a true lunker is a story, not a routine.
  const skew = Math.pow(rng(), 1.45);
  const kg = sp.kg[0] + skew * (sp.kg[1] - sp.kg[0]);
  return { sp, kg };
}

function spotForPower(power) {
  for (let i = SPOTS.length - 1; i >= 0; i--) {
    if (power >= SPOTS[i].zone[0]) return i;
  }
  return 0;
}

function refreshPanels() {
  ui.updateHud(state);
  ui.renderLog(state);
  ui.renderShop(state, buyGear);
  ui.renderJournal(state);
  ui.markSpot(state.spot, state.phase === 'idle');
}

function setPhase(phase) {
  state.phase = phase;
  ui.markSpot(state.spot, phase === 'idle');
  ui.updateHud(state);
}

// ---- the cast -------------------------------------------------------

function beginCharge() {
  state.power = 0;
  state.powerDir = 1;
  setPhase('charging');
  ui.hideBanner();
}

function releaseCast() {
  const tip = rodTip(view());
  state.castFrom = { x: tip.x, y: tip.y };
  state.landingX = castX(state.power);
  state.actualSpot = spotForPower(state.power);
  state.castT = 0;
  setPhase('casting');
  sfx.cast();
}

function landCast() {
  const spot = SPOTS[state.actualSpot];
  state.bobber.x = state.landingX;
  state.bobber.y = SURFACE;
  state.hooked = rollFish(state.actualSpot);
  const wait = rand(spot.biteDelay[0], spot.biteDelay[1])
    * state.weather.biteMul * LURE_BITE[state.gear.lure];
  state.waitT = 0;
  state.biteAt = wait;
  // One or two teasing nibbles before the real thing.
  state.nibbleAt = [wait * rand(0.35, 0.55)];
  if (rng() < 0.55) state.nibbleAt.push(wait * rand(0.65, 0.85));
  const fromLeft = rng() < 0.5;
  state.approacher = {
    sp: state.hooked.sp,
    x: state.bobber.x + (fromLeft ? -190 : 190),
    y: SURFACE + 60 + spot.depth * 130,
    dir: fromLeft ? 1 : -1,
    len: 52 + state.hooked.kg * 15,
  };
  setPhase('waiting');
  sfx.plop();
  splash(state.bobber.x, SURFACE, 12);
  ripple(state.bobber.x, true);
  if (state.actualSpot !== state.spot) {
    ui.showBanner(`Landed in ${spot.name} instead`, false, 1700);
  }
}

// ---- the strike -----------------------------------------------------

function startBite() {
  setPhase('bite');
  state.biteWindow = state.hooked.sp.rarity === 'Legendary' ? 0.75 : 0.95;
  sfx.bite();
  splash(state.bobber.x, SURFACE, 22);
  ripple(state.bobber.x, true);
}

function scareFish(message) {
  state.hooked = null;
  state.approacher = null;
  setPhase('idle');
  ui.showBanner(message, true, 2200);
  sfx.escape();
}

function strike() {
  const sp = state.hooked.sp;
  state.startDistance = (9 + state.power * 34) * ROD_CAST[state.gear.rod];
  state.distance = state.startDistance;
  state.tension = 24;
  state.fishRunning = false;
  state.fishTelegraph = false;
  state.restT = rand(1.1, 2.0) * (1.15 - sp.fight * 0.5);
  state.runT = 0;
  state.reeling = false;
  state.approacher = null;
  setPhase('reeling');
  sfx.strike();
  splash(state.bobber.x, SURFACE, 26);
  ui.showBanner(`Hooked! Hold to reel — ease off when it runs`, false, 2100);
}

// ---- input ----------------------------------------------------------

let pressHeld = false;
function press() {
  if (pressHeld) return;
  pressHeld = true;
  switch (state.phase) {
    case 'idle': beginCharge(); break;
    case 'bite': strike(); break;
    case 'waiting':
    case 'nibble':
      scareFish('Too soon — you yanked the lure away');
      break;
    case 'reeling': state.reeling = true; break;
    case 'caught':
      if (state.time - state.caughtAt > 0.5) dismissCatch();
      break;
    default: break;
  }
}
function release() {
  pressHeld = false;
  if (state.phase === 'charging') releaseCast();
  if (state.phase === 'reeling') state.reeling = false;
}

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.key >= '1' && e.key <= '3' && state.phase === 'idle') {
    state.spot = Number(e.key) - 1;
    refreshPanels();
    ui.showBanner(SPOTS[state.spot].name, false, 1300);
  }
  else if (e.key === 'l' || e.key === 'L') ui.showTab('log');
  else if (e.key === 'b' || e.key === 'B') ui.showTab('shop');
  else if (e.key === 'j' || e.key === 'J') ui.showTab('journal');
  else if (e.key === 'm' || e.key === 'M') {
    ui.showBanner(toggleMute() ? 'Sound off' : 'Sound on', false, 1100);
  }
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { e.preventDefault(); release(); }
});
document.querySelectorAll('.spot-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (state.phase !== 'idle') return;
    state.spot = Number(btn.dataset.spot);
    refreshPanels();
    ui.showBanner(`${SPOTS[state.spot].name} — ${SPOTS[state.spot].blurb}`, false, 1600);
  });
});
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => ui.showTab(btn.dataset.tab));
});
document.getElementById('sell-btn').addEventListener('click', sellCreel);

// ---- money and gear -------------------------------------------------

function sellCreel() {
  if (!state.creel.length || state.phase !== 'idle') return;
  const total = state.creel.reduce((s, f) => s + f.value, 0);
  state.coins += total;
  state.earnedToday += total;
  state.creel = [];
  sfx.coin();
  ui.showBanner(`Sold for ${total}c — pocket now ${state.coins}c`, false, 2400);
  refreshPanels();
}

function buyGear(id) {
  const gear = GEAR.find((g) => g.id === id);
  const tier = state.gear[id];
  if (tier >= gear.tiers.length - 1) return;
  const price = gear.prices[tier];
  if (state.coins < price) { sfx.denied(); return; }
  state.coins -= price;
  state.gear[id] = tier + 1;
  sfx.buy();
  ui.showBanner(`${gear.tiers[tier + 1].name} — yours now`, false, 2200);
  refreshPanels();
}

// ---- landing a fish -------------------------------------------------

let dismissCard = null;
function landFish() {
  const { sp, kg } = state.hooked;
  const prev = state.journal[sp.id];
  const record = !prev || kg > prev.bestKg;
  const value = Math.max(1, Math.round(kg * sp.price * (record && prev ? 1.25 : 1)));
  const fish = {
    sp, kg, value, record: record && !!prev,
    spotName: SPOTS[state.actualSpot].name,
    hour: state.hour,
  };
  state.creel.push(fish);
  state.journal[sp.id] = {
    count: (prev ? prev.count : 0) + 1,
    bestKg: Math.max(prev ? prev.bestKg : 0, kg),
  };
  state.hooked = null;
  state.caughtAt = state.time;
  setPhase('caught');
  sfx.caught(sp.rarity);
  splash(292, SURFACE, 30, 'spark');
  dismissCard = ui.showCatchCard(fish, state.creel.length, () => {
    dismissCard = null;
    setPhase('idle');
    refreshPanels();
    maybeEndDay();
  });
  refreshPanels();
}
function dismissCatch() {
  if (dismissCard) dismissCard();
}

function loseFish(message) {
  state.hooked = null;
  setPhase('idle');
  ui.showBanner(message, true, 2600);
  refreshPanels();
  maybeEndDay();
}

// ---- the day --------------------------------------------------------

function maybeEndDay() {
  if (state.hour < DAY_END || state.phase !== 'idle') return;
  // Lantern time: whatever is still in the creel sells at the counter.
  const creelValue = state.creel.reduce((s, f) => s + f.value, 0);
  const all = [...state.creel];
  state.coins += creelValue;
  state.earnedToday += creelValue;
  const best = all.sort((a, b) => b.kg - a.kg)[0] || null;
  const summary = {
    day: state.day,
    count: state.dayCatchCount,
    weight: state.dayCatchWeight,
    best: state.dayBest,
    earned: state.earnedToday,
    coins: state.coins,
    journalKnown: Object.keys(state.journal).length,
  };
  state.creel = [];
  setPhase('dayend');
  sfx.dayEnd();
  refreshPanels();
  ui.showDayEnd(summary, nextDay);
}

function nextDay() {
  state.day += 1;
  state.hour = DAY_START;
  state.earnedToday = 0;
  state.dayCatchCount = 0;
  state.dayCatchWeight = 0;
  state.dayBest = null;
  state.weather = pick(WEATHERS);
  seedScenery();
  setPhase('idle');
  refreshPanels();
  ui.showBanner(`Day ${state.day} — ${state.weather.label}. ${state.weather.note}`, false, 3400);
}

// ---- simulation step ------------------------------------------------

function update(dt) {
  state.time += dt;
  if (state.phase !== 'dayend') {
    state.hour += (dt * MINUTES_PER_SECOND) / 60;
  }

  for (const c of state.clouds) {
    c.x += c.drift * dt * (state.weather.id === 'breeze' ? 2.2 : 1);
    if (c.x - 90 > W) c.x = -90;
  }
  for (const b of state.birds) {
    b.x += b.speed * dt;
    if (b.x > W + 30) { b.x = -30; b.y = rand(60, 170); }
  }
  for (const f of state.ambient) {
    f.x += f.dir * (14 + f.speed * 16) * dt;
    f.y += Math.sin(state.time * 1.4 + f.phase) * 7 * dt;
    if (f.x > W + 70) { f.x = -70; f.dir = 1; }
    if (f.x < -70) { f.x = W + 70; f.dir = -1; }
  }
  state.particles = state.particles.filter((p) => {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.life -= dt * 1.15;
    return p.life > 0;
  });
  state.ripples = state.ripples.filter((r) => {
    r.r += r.grow * dt;
    r.alpha -= dt * 0.55;
    return r.alpha > 0;
  });

  switch (state.phase) {
    case 'charging': {
      state.power += state.powerDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'casting': {
      state.castT += dt / 0.78;
      const t = Math.min(1, state.castT);
      const from = state.castFrom;
      state.bobber.x = from.x + (state.landingX - from.x) * t;
      state.bobber.y = from.y + (SURFACE - from.y) * t - Math.sin(t * Math.PI) * 150;
      if (state.castT >= 1) landCast();
      break;
    }
    case 'waiting':
    case 'nibble': {
      state.waitT += dt;
      const dip = state.phase === 'nibble' ? 7 : 0;
      state.bobber.y = SURFACE + Math.sin(state.time * 2.6) * 2.4 + dip;
      if (state.approacher) {
        const a = state.approacher;
        const tx = state.bobber.x - a.dir * 34;
        const ty = SURFACE + 44 + SPOTS[state.actualSpot].depth * 90;
        a.x += (tx - a.x) * Math.min(1, dt * 0.55);
        a.y += (ty - a.y) * Math.min(1, dt * 0.55);
      }
      if (rng() < dt * 0.5) ripple(state.bobber.x);
      if (state.phase === 'waiting' && state.nibbleAt.length && state.waitT >= state.nibbleAt[0]) {
        state.nibbleAt.shift();
        setPhase('nibble');
        state.nibbleT = 0.55;
        sfx.nibble();
        ripple(state.bobber.x);
      } else if (state.phase === 'nibble') {
        state.nibbleT -= dt;
        if (state.nibbleT <= 0) setPhase('waiting');
      }
      if (state.waitT >= state.biteAt) startBite();
      break;
    }
    case 'bite': {
      state.bobber.y = SURFACE + 15 + Math.sin(state.time * 22) * 3;
      if (rng() < dt * 6) ripple(state.bobber.x, true);
      state.biteWindow -= dt;
      if (state.biteWindow <= 0) scareFish('It spat the hook — strike faster next time');
      break;
    }
    case 'reeling': {
      const sp = state.hooked.sp;
      // The fish's rhythm: rest, telegraph, run. Reading it is the game.
      if (state.fishRunning) {
        state.runT -= dt;
        if (state.runT <= 0) {
          state.fishRunning = false;
          state.restT = rand(1.6, 3.0) * (1.25 - sp.fight * 0.5);
        }
      } else {
        state.restT -= dt;
        state.fishTelegraph = state.restT < 0.38;
        if (state.restT <= 0) {
          state.fishRunning = true;
          state.fishTelegraph = false;
          state.runT = rand(0.55, 1.05) * (0.6 + sp.fight * 0.65);
          sfx.run();
          splash(fishScreenX(), SURFACE, 14);
        }
      }
      const lineEase = 62 / LINE_SAFE[state.gear.line];
      if (state.reeling) {
        const windSpeed = (4.6 * ROD_REEL[state.gear.rod]) * (1 - sp.fight * 0.3);
        state.distance -= windSpeed * dt * (state.fishRunning ? 0.3 : 1);
        const load = state.fishRunning ? 54 : 12 + sp.fight * 8;
        state.tension += load * lineEase * state.weather.tensionMul * dt;
        if (rng() < dt * 3) ripple(fishScreenX());
      } else {
        state.tension -= 42 * dt;
        if (state.fishRunning) {
          state.distance += (0.7 + sp.fight * 2.1) * dt;
        } else if (state.tension < 6) {
          state.distance += 0.55 * dt;  // slack line drifts back out
        }
      }
      state.tension = Math.max(0, state.tension);
      if (state.tension >= 100) {
        sfx.snap();
        loseFish(`SNAP! The ${sp.name} took your lure with it`);
        break;
      }
      if (state.distance > state.startDistance + 26) {
        loseFish(`The ${sp.name} ran to deep water and shook free`);
        break;
      }
      if (state.distance <= 0.7) {
        state.dayCatchCount = (state.dayCatchCount || 0) + 1;
        state.dayCatchWeight = (state.dayCatchWeight || 0) + state.hooked.kg;
        if (!state.dayBest || state.hooked.kg > state.dayBest.kg) {
          state.dayBest = { sp: state.hooked.sp, kg: state.hooked.kg };
        }
        landFish();
      }
      break;
    }
    case 'idle': {
      maybeEndDay();
      break;
    }
    default: break;
  }
  ui.updateHud(state);
}

function fishScreenX() {
  const frac = Math.max(0, Math.min(1, state.distance / state.startDistance));
  return 296 + frac * (state.landingX - 296);
}

// What render.js is allowed to see.
function view() {
  const inWater = ['casting', 'waiting', 'nibble', 'bite'].includes(state.phase);
  let hookedView = null;
  let lineTarget = null;
  if (inWater) lineTarget = { x: state.bobber.x, y: state.bobber.y - 8 };
  if (state.phase === 'reeling' && state.hooked) {
    const fx = fishScreenX();
    const thrash = state.fishRunning ? 7 : state.fishTelegraph ? 4 : 2;
    const fy = SURFACE + 16 + Math.sin(state.time * (state.fishRunning ? 13 : 6)) * thrash;
    hookedView = {
      sp: state.hooked.sp, x: fx, y: fy,
      len: Math.min(178, 80 + state.hooked.kg * 19),
      dir: -1, running: state.fishRunning,
    };
    lineTarget = { x: fx - hookedView.len * 0.48, y: fy - 4 };
  } else if (state.approacher && (state.phase === 'waiting' || state.phase === 'nibble' || state.phase === 'bite')) {
    hookedView = {
      sp: state.approacher.sp, x: state.approacher.x, y: state.approacher.y,
      len: state.approacher.len, dir: state.approacher.dir, running: false,
    };
  }
  return {
    time: state.time,
    hour: Math.min(state.hour, DAY_END),
    weather: state.weather.id,
    phase: state.phase,
    power: state.power,
    castT: state.castT,
    tension: state.tension,
    lineSafe: LINE_SAFE[state.gear.line],
    distance: state.distance,
    startDistance: state.startDistance,
    fishRunning: state.fishRunning,
    reeling: state.reeling,
    bobber: state.bobber,
    bobberVisible: inWater,
    lineTarget,
    hooked: hookedView,
    ambient: state.ambient,
    clouds: state.clouds,
    birds: state.birds,
    particles: state.particles,
    ripples: state.ripples,
    creelCount: state.creel.length,
    spotZone: SPOTS[state.spot].zone,
    spotName: SPOTS[state.spot].name,
  };
}

// ---- boot -----------------------------------------------------------

state.dayCatchCount = 0;
state.dayCatchWeight = 0;
state.dayBest = null;
state.weather = pick(WEATHERS);
seedScenery();
refreshPanels();
ui.showBanner(`Day 1 — ${state.weather.label}. Hold Space to cast`, false, 3600);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(dt);
  drawScene(ctx, view());
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
