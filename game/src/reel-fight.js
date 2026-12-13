// reel-fight.js — the fight on the line. The fish telegraphs itself:
// calm water (green) means reel; a run (red, arrow showing its surge)
// means ease off or tension spikes and the line can snap. Reading the
// fish, not mashing, is what lands it.

import { VIEW, gearStats } from './config.js';
import { priceFor, rollWeight } from './species-table.js';
import { addSplash, say } from './lake-world.js';
import { sfx } from './audio-synth.js';

export function beginFight(day) {
  const species = day.bite.species;
  const kg = rollWeight(day.rng, species);
  day.fight = {
    species, kg,
    distance: Math.min(1, Math.max(0.35, (day.cast.bobberX - 340) / 880)), // 1 = far, 0 = at the dock
    tension: 0.32,
    stamina: 0.55 + species.fight * 0.5 + kg * 0.03,
    mood: 'calm', moodT: 1.1 + day.rng() * 0.9, runDir: 1,
    fishX: day.cast.bobberX, fishY: VIEW.waterY + 90, leap: 0, leapT: 0,
    clickT: 0, strainT: 0,
  };
  day.phase = 'fight';
  addSplash(day, day.cast.bobberX, 1.15);
  sfx.splash();
  say(day, `Hooked! Something ${species.fight > 1 ? 'heavy' : 'lively'} is on the line.`, 2.4);
}

export function updateFight(day, dt, reeling) {
  const f = day.fight;
  const stats = gearStats(day.gear);
  const strength = f.species.fight * (0.75 + f.kg * 0.06);

  // Mood cycle: calm → telegraph (shiver, arrow) → run → tired calm.
  f.moodT -= dt;
  if (f.moodT <= 0) {
    if (f.mood === 'calm') {
      f.mood = 'telegraph'; f.moodT = 0.65; f.runDir = day.rng() < 0.5 ? -1 : 1;
    } else if (f.mood === 'telegraph') {
      f.mood = 'run'; f.moodT = 0.8 + day.rng() * 0.9 * Math.min(1.4, strength);
      if (day.rng() < 0.55) { f.leap = 1; f.leapT = 0; addSplash(day, f.fishX, 1.2); sfx.splash(); }
    } else {
      f.mood = 'calm'; f.moodT = 1.2 + day.rng() * 1.1;
      f.stamina -= 0.16 + strength * 0.05;   // every run it spends tires it
    }
  }

  const running = f.mood === 'run';
  if (reeling) {
    // Reeling gains line, fastest when the fish is calm or tired.
    const gain = (running ? 0.028 : 0.105) * (1.25 - Math.min(0.6, strength * 0.22));
    f.distance -= gain * dt;
    f.tension += (running ? 0.85 * strength * stats.spikeSoftness : 0.11 * strength) * dt;
    f.clickT -= dt;
    if (f.clickT <= 0) { sfx.reelClick(); f.clickT = 0.09; }
  } else {
    f.tension -= 0.55 * dt;
    if (running) f.distance += 0.045 * strength * dt;  // it takes line back
  }
  if (running && !reeling) f.tension += 0.10 * strength * dt; // even eased, a run pulls
  f.tension = Math.max(0.04, f.tension);
  if (f.tension > 0.78) {
    f.strainT -= dt;
    if (f.strainT <= 0) { sfx.lineStrain(); f.strainT = 0.34; }
  }

  // Fish position follows distance; it leaps clear of the water on runs.
  f.fishX = 360 + f.distance * 800 + Math.sin(day.clock * 2.1) * 14;
  if (f.leap > 0) {
    f.leapT += dt * 1.7;
    f.leap = Math.max(0, 1 - f.leapT);
    if (f.leap === 0) addSplash(day, f.fishX, 1.05);
  }
  const leapH = Math.sin(Math.min(1, f.leapT) * Math.PI) * (f.leap > 0 ? 150 : 0);
  f.fishY = VIEW.waterY + 78 - leapH + Math.sin(day.clock * 3.4) * 7;

  if (f.tension >= stats.tensionCap) {
    day.snapped += 1;
    sfx.snapped();
    say(day, 'The line snapped! Ease off while it runs — watch for the red surge.', 3.4);
    return 'snapped';
  }
  if (f.distance <= 0.02 || f.stamina <= 0) return landFish(day);
  if (f.distance >= 1.12) {
    day.escaped += 1;
    say(day, 'It ran the line out and was gone. Reel while it rests.', 3.2);
    return 'escaped';
  }
  return null;
}

function landFish(day) {
  const f = day.fight;
  const coins = priceFor(f.species, f.kg);
  const isNew = !day.log[f.species.id];
  const entry = day.log[f.species.id] || { count: 0, bestKg: 0, totalCoins: 0 };
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, f.kg);
  entry.totalCoins += coins;
  day.log[f.species.id] = entry;
  day.catchCount += 1;
  day.coins += coins;
  day.dayEarned += coins;
  day.lastCatch = { species: f.species, kg: f.kg, coins, isNew };
  day.banner = { t: 0, kind: 'caught' };
  day.phase = 'caught';
  addSplash(day, 372, 1.5);
  sfx.caught();
  setTimeout(() => sfx.coin(), 420);
  return 'caught';
}
