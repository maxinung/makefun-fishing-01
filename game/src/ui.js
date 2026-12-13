// Ember Cove — the paper side of the game: HUD chips, catch log,
// harbor shop, journal, banners and cards. main.js calls these when
// something changes; this file never touches the simulation.

import { GEAR, SPECIES, RARITY_COLORS, DAY_GOAL } from './data.js';

const $ = (id) => document.getElementById(id);

export function fmtClock(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function updateHud(state) {
  $('hud-day').textContent = state.day;
  $('hud-clock').textContent = fmtClock(state.hour);
  $('hud-weather').textContent = state.weather.label;
  $('hud-coins').textContent = state.coins;
  const creelValue = state.creel.reduce((s, f) => s + f.value, 0);
  $('hud-creel').textContent = `${state.creel.length} fish · ${creelValue}c`;
  $('hud-goal').textContent = state.earnedToday >= DAY_GOAL
    ? `Goal met ✓ ${state.earnedToday}c`
    : `Earn ${DAY_GOAL}c (${state.earnedToday})`;
  $('log-total').textContent = `${creelValue}c`;
  $('shop-coins').textContent = `${state.coins}c`;
  const sell = $('sell-btn');
  sell.disabled = state.creel.length === 0 || state.phase !== 'idle';
  sell.textContent = state.creel.length
    ? `Sell the whole creel · ${creelValue}c`
    : 'Sell the whole creel';
}

export function markSpot(index, enabled) {
  document.querySelectorAll('.spot-btn').forEach((btn, i) => {
    btn.classList.toggle('active', i === index);
    btn.disabled = !enabled;
  });
}

export function showTab(name) {
  document.querySelectorAll('.tab-btn').forEach((b) =>
    b.classList.toggle('active', b.dataset.tab === name));
  for (const tab of ['log', 'shop', 'journal']) {
    $(`tab-${tab}`).classList.toggle('hidden', tab !== name);
  }
}

export function renderLog(state) {
  const list = $('catch-log');
  list.innerHTML = '';
  $('log-empty').style.display = state.creel.length ? 'none' : 'block';
  // Newest first, so the latest catch is what the eye lands on.
  for (const fish of [...state.creel].reverse()) {
    const li = document.createElement('li');
    const sw = document.createElement('span');
    sw.className = 'swatch';
    sw.style.background = `linear-gradient(180deg, ${fish.sp.body} 55%, ${fish.sp.belly})`;
    const name = document.createElement('span');
    name.className = 'log-name';
    name.innerHTML = `<b>${fish.sp.name}</b>${fish.record ? ' ★' : ''}`
      + `<small>${fish.kg.toFixed(2)} kg · ${fish.spotName} · ${fmtClock(fish.hour)}</small>`;
    const value = document.createElement('span');
    value.className = 'log-value';
    value.textContent = `${fish.value}c`;
    li.append(sw, name, value);
    list.appendChild(li);
  }
}

export function renderShop(state, onBuy) {
  const wrap = $('shop-list');
  wrap.innerHTML = '';
  for (const gear of GEAR) {
    const tier = state.gear[gear.id];
    const maxed = tier >= gear.tiers.length - 1;
    const price = maxed ? null : gear.prices[tier];
    const item = document.createElement('div');
    item.className = 'shop-item';
    const pips = '●'.repeat(tier + 1) + '○'.repeat(gear.tiers.length - tier - 1);
    item.innerHTML = `
      <div class="grow">
        <h3>${gear.icon} ${gear.name} — ${gear.tiers[tier].name}</h3>
        <p>${maxed ? gear.tiers[tier].note : `Next: <b>${gear.tiers[tier + 1].name}</b> — ${gear.tiers[tier + 1].note}`}</p>
        <span class="pips">${pips}</span>
      </div>`;
    const btn = document.createElement('button');
    btn.className = 'buy-btn';
    btn.textContent = maxed ? 'Best owned' : `Buy · ${price}c`;
    btn.disabled = maxed || state.coins < price;
    btn.addEventListener('click', () => onBuy(gear.id));
    item.appendChild(btn);
    wrap.appendChild(item);
  }
}

export function renderJournal(state) {
  const list = $('journal-list');
  list.innerHTML = '';
  let known = 0;
  for (const sp of SPECIES) {
    const rec = state.journal[sp.id];
    const li = document.createElement('li');
    if (rec) {
      known++;
      li.innerHTML = `<span class="swatch" style="background:linear-gradient(180deg, ${sp.body} 55%, ${sp.belly})"></span>
        <span class="log-name"><b>${sp.name}</b>
        <small>${sp.rarity} · caught ${rec.count}× · best ${rec.bestKg.toFixed(2)} kg</small></span>
        <span class="log-value">${sp.price}c/kg</span>`;
    } else {
      li.innerHTML = `<span class="swatch" style="background:#cbbfa4"></span>
        <span class="log-name journal-unknown">??? — not caught yet
        <small>${sp.rarity} · somewhere in the cove</small></span>`;
    }
    list.appendChild(li);
  }
  $('journal-count').textContent = `${known} / ${SPECIES.length}`;
}

let bannerTimer = null;
export function showBanner(text, alarm = false, ms = 2400) {
  const banner = $('banner');
  banner.textContent = text;
  banner.classList.toggle('alarm', alarm);
  banner.classList.remove('hidden');
  clearTimeout(bannerTimer);
  if (ms > 0) bannerTimer = setTimeout(() => banner.classList.add('hidden'), ms);
}
export function hideBanner() {
  clearTimeout(bannerTimer);
  $('banner').classList.add('hidden');
}

export function showCatchCard(fish, totalCreel, onDone) {
  const card = $('catch-card');
  const color = RARITY_COLORS[fish.sp.rarity];
  card.innerHTML = `
    <div class="rarity" style="color:${color}">— ${fish.sp.rarity} catch —</div>
    <svg viewBox="0 0 220 84" width="220" height="84" aria-hidden="true">
      <path d="M52 42 L14 14 Q26 42 14 70 Z" fill="${fish.sp.fin}"/>
      <path d="M196 42 Q160 6 104 8 Q58 10 46 42 Q58 74 104 76 Q160 78 196 42 Z" fill="${fish.sp.body}"/>
      <path d="M196 42 Q160 66 104 68 Q66 68 52 52 Q70 76 104 76 Q160 78 196 42 Z" fill="${fish.sp.belly}" opacity="0.85"/>
      <circle cx="168" cy="34" r="6" fill="#10222c"/>
      <circle cx="170" cy="32" r="2" fill="#ffffff"/>
      <path d="M120 16 Q112 42 120 68" stroke="rgba(18,42,54,0.4)" stroke-width="4" fill="none"/>
    </svg>
    <h2>${fish.sp.name}</h2>
    <div class="stats">
      <div><b>${fish.kg.toFixed(2)} kg</b><span>weight</span></div>
      <div><b>${fish.value}c</b><span>value</span></div>
      <div><b>${totalCreel}</b><span>in creel</span></div>
    </div>
    <p class="flavor">“${fish.sp.flavor}”</p>
    ${fish.record ? '<span class="record-tag">★ New record — +25% at the counter</span>' : ''}
    <p class="fineprint" style="text-align:center">Space / click to cast again</p>`;
  card.classList.remove('hidden');
  const dismiss = () => {
    card.classList.add('hidden');
    window.removeEventListener('pointerdown', dismiss);
    onDone();
  };
  // A beat before it can be dismissed, so a held reel button
  // does not skip straight past the fish you just landed.
  setTimeout(() => window.addEventListener('pointerdown', dismiss), 450);
  return dismiss;
}

export function showDayEnd(summary, onNextDay) {
  const panel = $('day-end');
  const goalLine = summary.earned >= DAY_GOAL
    ? `Goal met — the harbor master nods at you.`
    : `Short of the ${DAY_GOAL}c goal. Tomorrow, then.`;
  panel.innerHTML = `
    <h2>🌅 Day ${summary.day} at Ember Cove</h2>
    <table>
      <tr><td>Fish landed</td><td>${summary.count}</td></tr>
      <tr><td>Total weight</td><td>${summary.weight.toFixed(2)} kg</td></tr>
      <tr><td>Best fish</td><td>${summary.best ? `${summary.best.sp.name} · ${summary.best.kg.toFixed(2)} kg` : '—'}</td></tr>
      <tr><td>Earned today</td><td>${summary.earned}c</td></tr>
      <tr><td>Coins in pocket</td><td>${summary.coins}c</td></tr>
      <tr><td>Journal</td><td>${summary.journalKnown} / ${SPECIES.length} species</td></tr>
    </table>
    <p class="verdict">${goalLine}</p>
    <button class="big-btn" id="next-day-btn">Sleep — start day ${summary.day + 1}</button>`;
  panel.classList.remove('hidden');
  $('next-day-btn').addEventListener('click', () => {
    panel.classList.add('hidden');
    onNextDay();
  });
}
