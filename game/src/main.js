// main.js — Lantern Tide's loop and state machine: title → aim → charge →
// cast → wait → strike → fight → caught, with the shop and catch log as
// overlays, spots and times of day turning underneath. Also holds the
// deterministic ?shot= scenes the screenshots are taken from.

import { VIEW } from './config.js';
import { SPECIES } from './species-table.js';
import { advanceTime, createDay, say, updateAmbient } from './lake-world.js';
import { beginCharge, releaseCast, strike, updateBiteWindow, updateCastFly, updateCharge, updateWaiting } from './casting-and-bite.js';
import { beginFight, updateFight } from './reel-fight.js';
import { buyGear } from './catch-log-and-shop.js';
import { drawLake, drawSplashes } from './render-lake.js';
import { drawAngler, drawFish, drawLine } from './render-angler-and-fish.js';
import {
  drawBobber, drawCaughtBanner, drawDayEnd, drawFightMeters, drawLogPanel,
  drawMessage, drawPowerMeter, drawPrompt, drawShopPanel, drawTitle, drawTopBar,
} from './render-hud.js';
import { createInput } from './input.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const shotName = new URLSearchParams(location.search).get('shot');

const day = createDay(shotName ? 20261213 : (Date.now() % 2147483647));
const ui = { buttons: [] };
let frames = 0;

function nextCast() {
  day.cast = null;
  day.bite = null;
  day.fight = null;
  day.lastCatch = null;
  advanceTime(day);
  if (day.castsLeft <= 0) {
    day.phase = 'dayEnd';
    say(day, 'The last cast is in. Here is what the day was worth.', 4);
  } else {
    day.phase = 'aim';
  }
}

function newDay() {
  day.castsLeft = 14;
  day.castsMade = 0;
  day.dayEarned = 0;
  day.catchCount = 0;
  day.escaped = 0;
  day.snapped = 0;
  day.phase = 'aim';
  say(day, 'A new day on Duskwater. The lantern is lit.', 3);
}

const input = createInput(canvas, {
  onPress() {
    if (day.overlay) return;
    if (day.phase === 'title') { day.phase = 'aim'; say(day, 'Dusk on the Lantern Shallows. Hold SPACE to charge your cast.', 3.4); }
    else if (day.phase === 'aim') beginCharge(day);
    else if (day.phase === 'waiting' || day.phase === 'bite') {
      const result = strike(day);
      if (result === 'hooked') beginFight(day);
      else if (result === 'scared') nextCast();
    } else if (day.phase === 'caught') nextCast();
    else if (day.phase === 'dayEnd') newDay();
  },
  onRelease() {
    if (day.phase === 'charging') {
      day.castsLeft -= 1;
      day.castsMade += 1;
      releaseCast(day);
    }
  },
  onKey(code) {
    if (code === 'KeyB') day.overlay = day.overlay === 'shop' ? null : 'shop';
    else if (code === 'KeyL') day.overlay = day.overlay === 'log' ? null : 'log';
    else if (code === 'Escape') day.overlay = null;
    else if (['Digit1', 'Digit2', 'Digit3'].includes(code) && ['aim', 'title', 'caught'].includes(day.phase)) {
      day.spot = Number(code.slice(-1)) - 1;
      const names = ['Lantern Shallows — quick bites, small fish', 'Reed Bend — pike country', 'Moonlit Deep — cold, deep, ancient'];
      say(day, names[day.spot], 2.8);
    }
  },
  onClick(x, y) {
    for (const b of ui.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        if (b.action.startsWith('spot:') && ['aim', 'title', 'caught'].includes(day.phase)) {
          day.spot = Number(b.action.slice(5));
        } else if (b.action.startsWith('buy:')) {
          buyGear(day, b.action.slice(4));
        }
        return true;
      }
    }
    return false;
  },
});

function update(dt) {
  day.clock += dt;
  updateAmbient(day, dt);
  if (day.overlay) return;
  switch (day.phase) {
    case 'charging': updateCharge(day, dt); break;
    case 'castFly': updateCastFly(day, dt); break;
    case 'waiting': updateWaiting(day, dt); break;
    case 'bite':
      updateWaiting(day, dt);
      if (updateBiteWindow(day, dt) === 'escaped') nextCast();
      break;
    case 'fight': {
      const result = updateFight(day, dt, input.held);
      if (result === 'snapped' || result === 'escaped') nextCast();
      break;
    }
    default: break;
  }
}

function rodPoseAndBend() {
  if (day.phase === 'charging') return { pose: 'charge', bend: 0.25 + day.cast.power * 0.4 };
  if (day.phase === 'fight') return { pose: 'fight', bend: Math.min(1, 0.35 + day.fight.tension * 0.6) };
  if (day.phase === 'bite') return { pose: 'fight', bend: 0.55 };
  if (day.phase === 'waiting' || day.phase === 'castFly') return { pose: 'aim', bend: 0.18 };
  return { pose: 'aim', bend: 0.08 };
}

function render() {
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b1c28';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - VIEW.w * scale) / 2, (canvas.height - VIEW.h * scale) / 2);

  drawLake(ctx, day);

  // The fish that is coming for the lure, visible under the bobber.
  if ((day.phase === 'waiting' || day.phase === 'bite') && day.bite) {
    const c = day.cast;
    const near = day.phase === 'bite' ? 26 : 74 + Math.sin(day.clock * 1.8) * 18;
    drawFish(ctx, day.bite.species, c.bobberX - near, VIEW.waterY + 64, 118, 1,
      { time: day.clock, wagSpeed: 8, tilt: -0.12 });
    // Lure glint below the bobber.
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath(); ctx.arc(c.bobberX, VIEW.waterY + 42, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(230,240,245,0.6)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(c.bobberX, VIEW.waterY + 8); ctx.lineTo(c.bobberX, VIEW.waterY + 42); ctx.stroke();
  }

  // The hooked fish, leaping or deep.
  if (day.phase === 'fight' && day.fight) {
    const f = day.fight;
    const size = 130 + f.species.len * 52 + f.kg * 3;
    drawFish(ctx, f.species, f.fishX, f.fishY, size, f.mood === 'run' ? f.runDir : -1,
      { time: day.clock, wagSpeed: 11, tilt: f.leap > 0 ? -0.5 : 0.08 });
  }
  if (day.phase === 'caught' && day.lastCatch) {
    drawFish(ctx, day.lastCatch.species, 438, VIEW.waterY - 58 + Math.sin(day.clock * 4) * 6,
      104 + day.lastCatch.species.len * 30, 1, { time: day.clock, wagSpeed: 9, tilt: -0.35 });
  }

  const { pose, bend } = rodPoseAndBend();
  const tip = drawAngler(ctx, day.clock, bend, pose);

  // Line to wherever the business end is.
  if (day.phase === 'castFly' && day.cast) drawLine(ctx, tip, day.cast.x, day.cast.y, false);
  else if ((day.phase === 'waiting' || day.phase === 'bite') && day.cast) {
    drawLine(ctx, tip, day.cast.bobberX, VIEW.waterY - 12 + (day.cast.bobberDip || 0), day.phase === 'bite');
  } else if (day.phase === 'fight' && day.fight) {
    drawLine(ctx, tip, day.fight.fishX - 40, day.fight.fishY - 8, true);
  } else if (day.phase === 'caught') {
    drawLine(ctx, tip, 430, VIEW.waterY - 84, true);
  }

  drawSplashes(ctx, day);
  drawBobber(ctx, day);

  ui.buttons = [];
  if (day.phase !== 'title') drawTopBar(ctx, day, ui);
  drawMessage(ctx, day);
  drawPowerMeter(ctx, day);
  drawFightMeters(ctx, day);
  drawCaughtBanner(ctx, day);
  drawPrompt(ctx, day);
  drawTitle(ctx, day);
  drawShopPanel(ctx, day, ui);
  drawLogPanel(ctx, day);
  drawDayEnd(ctx, day);
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

// ---- Deterministic demo scenes for screenshots (?shot=cover|bite|shop|night)
function seedLog(entries) {
  for (const [id, count, bestKg, coins] of entries) day.log[id] = { count, bestKg, totalCoins: coins };
}
function setupShot(name) {
  day.clock = 12.4;
  // Each demo scene gets its own arrangement of ambient fish.
  const seeds = { cover: 11, bite: 47, shop: 83, night: 129, log: 167 };
  if (seeds[name]) {
    const fresh = createDay(seeds[name] * 7919);
    day.ambient = fresh.ambient;
    day.fireflies = fresh.fireflies;
  }
  if (name === 'cover') {
    day.spot = 1; day.time = 2; day.phase = 'fight';
    day.castsLeft = 6; day.catchCount = 7; day.coins = 186; day.dayEarned = 214;
    day.gear = { rod: 1, line: 1, lure: 1 };
    seedLog([['glass-minnow', 3, 0.4, 15], ['ember-perch', 2, 1.4, 26], ['pearl-trout', 1, 2.2, 31], ['reed-pike', 1, 3.8, 42]]);
    const koi = SPECIES.find((s) => s.id === 'lantern-koi');
    day.fight = { species: koi, kg: 4.2, distance: 0.52, tension: 0.64, stamina: 0.9,
      mood: 'run', moodT: 99, runDir: 1, fishX: 800, fishY: VIEW.waterY - 96, leap: 0.6, leapT: 0.42, clickT: 0, strainT: 0 };
    // Frozen splash where the koi burst out.
    const drops = [];
    for (let i = 0; i < 34; i++) {
      const a = -Math.PI / 2 + (i / 34 - 0.5) * 1.9;
      const v = 90 + (i % 7) * 34;
      drops.push({ x: 790 + Math.cos(a) * v * 0.55, y: VIEW.waterY - Math.abs(Math.sin(a)) * v * 0.5, vx: 0, vy: 0, r: 2 + (i % 4) });
    }
    day.splashes = [{ t: 0.2, drops }];
    day.ripples = [{ x: 790, y: VIEW.waterY + 4, r: 58, alpha: 0.8 }, { x: 790, y: VIEW.waterY + 4, r: 96, alpha: 0.45 }];
  } else if (name === 'bite') {
    day.spot = 0; day.time = 0; day.phase = 'bite';
    day.castsLeft = 11; day.catchCount = 3; day.coins = 74; day.dayEarned = 58;
    seedLog([['glass-minnow', 2, 0.5, 11], ['ember-perch', 1, 1.1, 14]]);
    day.cast = { power: 0.6, bobberX: 806, bobberDip: 22, sunk: true };
    day.bite = { species: SPECIES.find((s) => s.id === 'ember-perch'), state: 'trueBite', window: 99, nibblesLeft: 0, timer: 0 };
  } else if (name === 'shop') {
    day.spot = 1; day.time = 1; day.phase = 'aim'; day.overlay = 'shop';
    day.castsLeft = 8; day.catchCount = 6; day.coins = 248; day.dayEarned = 196;
    day.gear = { rod: 1, line: 0, lure: 2 };
    seedLog([['glass-minnow', 2, 0.4, 10], ['ember-perch', 2, 1.6, 28], ['reed-pike', 1, 4.5, 48], ['pearl-trout', 1, 2.8, 38]]);
  } else if (name === 'night') {
    day.spot = 2; day.time = 3; day.phase = 'caught';
    day.castsLeft = 3; day.catchCount = 11; day.coins = 512; day.dayEarned = 438;
    day.gear = { rod: 2, line: 2, lure: 2 };
    seedLog([['glass-minnow', 3, 0.5, 16], ['ember-perch', 2, 1.5, 27], ['pearl-trout', 1, 2.4, 33],
      ['reed-pike', 2, 4.1, 71], ['lantern-koi', 1, 4.2, 92], ['moon-catfish', 1, 7.6, 118], ['old-lanternback', 1, 19.4, 468]]);
    const legend = SPECIES.find((s) => s.id === 'old-lanternback');
    day.lastCatch = { species: legend, kg: 19.4, coins: 468, isNew: true };
  } else if (name === 'log') {
    day.spot = 1; day.time = 2; day.phase = 'aim'; day.overlay = 'log';
    day.castsLeft = 5; day.catchCount = 9; day.coins = 264; day.dayEarned = 312;
    day.gear = { rod: 1, line: 1, lure: 2 };
    seedLog([['glass-minnow', 3, 0.5, 16], ['ember-perch', 2, 1.6, 29], ['pearl-trout', 1, 2.8, 38],
      ['reed-pike', 1, 4.5, 48], ['lantern-koi', 1, 3.9, 84], ['moon-catfish', 1, 6.8, 97]]);
  }
  if (name) {
    day.message = '';
    day.messageT = 0;
  }
}
setupShot(shotName);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt);
  else day.clock += dt * 0.25; // demo scenes breathe slowly but stay composed
  render();
  frames += 1;
  if (shotName && frames >= 4) window.__shotReady = true;
  if (statusEl) statusEl.textContent = `${day.phase}, ${day.catchCount} caught, ${day.coins} coins`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
