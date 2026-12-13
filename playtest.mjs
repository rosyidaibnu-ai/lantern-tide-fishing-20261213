// playtest.mjs — headless logic test: a bot plays whole days with the
// reading strategy (strike only the true bite, reel calm, ease on runs)
// and a mashing bot for contrast. Run: node playtest.mjs
import { createDay } from './game/src/lake-world.js';
import { beginCharge, releaseCast, strike, updateBiteWindow, updateCastFly, updateCharge, updateWaiting } from './game/src/casting-and-bite.js';
import { beginFight, updateFight } from './game/src/reel-fight.js';
import { buyGear, daySummary } from './game/src/catch-log-and-shop.js';

function playDay(seed, smart) {
  const day = createDay(seed);
  day.phase = 'aim';
  let guard = 0;
  while (day.castsLeft > 0 && guard++ < 200000) {
    if (day.phase === 'aim') {
      day.spot = day.castsMade % 3;
      beginCharge(day);
      // charge to a strong cast
      while (day.cast.power < 0.85) updateCharge(day, 1 / 60);
      day.castsLeft -= 1; day.castsMade += 1;
      releaseCast(day);
    } else if (day.phase === 'castFly') updateCastFly(day, 1 / 60);
    else if (day.phase === 'waiting') {
      updateWaiting(day, 1 / 60);
      if (!smart && day.bite.state === 'nibble' && day.rng() < 0.05) {
        if (strike(day) === 'scared') { day.cast = null; day.bite = null; day.phase = 'aim'; }
      }
    } else if (day.phase === 'bite') {
      updateWaiting(day, 1 / 60);
      if (strike(day) === 'hooked') beginFight(day);
      else if (updateBiteWindow(day, 1 / 60) === 'escaped') { day.cast = null; day.bite = null; day.phase = 'aim'; }
    } else if (day.phase === 'fight') {
      const reeling = smart ? day.fight.mood !== 'run' : true;
      const result = updateFight(day, 1 / 60, reeling);
      if (result === 'snapped' || result === 'escaped') { day.cast = null; day.bite = null; day.fight = null; day.phase = 'aim'; }
    } else if (day.phase === 'caught') {
      day.cast = null; day.bite = null; day.fight = null; day.lastCatch = null; day.phase = 'aim';
      day.time = (day.time + 1) % 4;
      // spend on gear when possible, lure first
      for (const id of ['lure', 'line', 'rod']) buyGear(day, id);
    }
    day.clock += 1 / 60;
  }
  return daySummary(day);
}

let smartCaught = 0, smartEarned = 0, mashCaught = 0, mashSnapped = 0, smartSnapped = 0;
const DAYS = 60;
for (let i = 0; i < DAYS; i++) {
  const s = playDay(1000 + i * 37, true);
  smartCaught += s.caught; smartEarned += s.earned; smartSnapped += s.snapped;
  const m = playDay(1000 + i * 37, false);
  mashCaught += m.caught; mashSnapped += m.snapped;
}
console.log(`smart bot over ${DAYS} days: avg caught ${(smartCaught / DAYS).toFixed(1)}/14 casts, avg day worth ${Math.round(smartEarned / DAYS)} coins, snapped ${smartSnapped}`);
console.log(`mashing bot over ${DAYS} days: avg caught ${(mashCaught / DAYS).toFixed(1)}/14 casts, snapped ${mashSnapped}`);
if (smartCaught / DAYS < 6) { console.error('FAIL: smart play catches too few'); process.exit(1); }
if (mashCaught >= smartCaught) { console.error('FAIL: mashing should lose to reading'); process.exit(1); }
console.log('PLAYTEST PASS');
