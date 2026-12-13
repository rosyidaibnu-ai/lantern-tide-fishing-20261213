// lake-world.js — the state of one day on Duskwater: spot, time, coins,
// gear, the catch log, and the ambient fish drifting under the surface.

import { DAY_CASTS, SPOTS, TIMES, VIEW } from './config.js';
import { SPECIES } from './species-table.js';
import { makeRng, range } from './random.js';

export function createDay(seed) {
  const rng = makeRng(seed);
  return {
    rng,
    phase: 'title',            // title | aim | charging | castFly | waiting | bite | fight | caught | dayEnd
    overlay: null,             // null | 'shop' | 'log'
    spot: 0, time: 2,          // start at dusk, the lake's best hour
    castsLeft: DAY_CASTS, castsMade: 0,
    coins: 25, dayEarned: 0,
    gear: { rod: 0, line: 0, lure: 0 },
    log: {},                   // speciesId -> { count, bestKg, totalCoins }
    catchCount: 0, escaped: 0, snapped: 0,
    message: '', messageT: 0,
    clock: 0,
    ambient: makeAmbientFish(rng),
    ripples: [], splashes: [], fireflies: makeFireflies(rng),
    cast: null, bite: null, fight: null, lastCatch: null,
    banner: null,
  };
}

export const spotOf = (day) => SPOTS[day.spot];
export const timeOf = (day) => TIMES[day.time];

// Ambient fish the player can see cruising the cutaway water. They hint at
// who lives at this spot and hour; the one that bites is rolled separately.
function makeAmbientFish(rng) {
  const fish = [];
  for (let i = 0; i < 11; i++) {
    fish.push({
      species: SPECIES[Math.floor(rng() * 6)],
      x: range(rng, 380, 1220), y: range(rng, VIEW.waterY + 55, 650),
      dir: rng() < 0.5 ? -1 : 1, speed: range(rng, 9, 26),
      phase: range(rng, 0, Math.PI * 2), size: range(rng, 34, 74),
    });
  }
  return fish;
}

function makeFireflies(rng) {
  return Array.from({ length: 26 }, () => ({
    x: range(rng, 40, 1240), y: range(rng, 120, 300),
    phase: range(rng, 0, Math.PI * 2), drift: range(rng, 4, 14),
  }));
}

export function updateAmbient(day, dt) {
  for (const f of day.ambient) {
    f.x += f.dir * f.speed * dt;
    f.phase += dt * 3.2;
    if (f.x < 350) { f.x = 350; f.dir = 1; }
    if (f.x > 1245) { f.x = 1245; f.dir = -1; }
  }
  for (const r of day.ripples) { r.r += dt * 46; r.alpha -= dt * 0.55; }
  day.ripples = day.ripples.filter((r) => r.alpha > 0);
  for (const s of day.splashes) {
    s.t += dt;
    for (const d of s.drops) { d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 900 * dt; }
  }
  day.splashes = day.splashes.filter((s) => s.t < 0.85);
  if (day.messageT > 0) day.messageT -= dt;
}

export function addRipple(day, x, big = false) {
  day.ripples.push({ x, y: VIEW.waterY + 4, r: big ? 16 : 7, alpha: big ? 0.85 : 0.6 });
}

export function addSplash(day, x, power = 1) {
  const drops = [];
  const n = Math.round(16 * power);
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (day.rng() - 0.5) * 1.5;
    const v = (130 + day.rng() * 240) * power;
    drops.push({ x, y: VIEW.waterY, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 1.6 + day.rng() * 2.6 });
  }
  day.splashes.push({ t: 0, drops });
  addRipple(day, x, power > 1.1);
}

export function say(day, text, seconds = 2.6) {
  day.message = text;
  day.messageT = seconds;
}

// Time moves on with every cast: dawn → noon → dusk → night → dawn…
export function advanceTime(day) {
  day.time = (day.time + 1) % TIMES.length;
}
