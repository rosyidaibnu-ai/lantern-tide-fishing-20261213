// catch-log-and-shop.js — what the day was worth, and spending it:
// the journal of species caught (count, best weight, coins) and the
// dockside shop where rod, line and lure each change how the next cast fishes.

import { DAY_GOAL_COINS, GEAR } from './config.js';
import { SPECIES } from './species-table.js';
import { say } from './lake-world.js';
import { sfx } from './audio-synth.js';

export function journalRows(day) {
  return SPECIES.map((s) => {
    const e = day.log[s.id];
    return { species: s, count: e ? e.count : 0, bestKg: e ? e.bestKg : 0, coins: e ? e.totalCoins : 0 };
  });
}

export function daySummary(day) {
  const rows = journalRows(day).filter((r) => r.count > 0);
  const heaviest = rows.reduce((best, r) => (!best || r.bestKg > best.bestKg ? r : best), null);
  return {
    caught: day.catchCount,
    speciesFound: rows.length,
    speciesTotal: SPECIES.length,
    earned: day.dayEarned,
    goal: DAY_GOAL_COINS,
    goalMet: day.dayEarned >= DAY_GOAL_COINS,
    heaviest,
    escaped: day.escaped,
    snapped: day.snapped,
  };
}

export function shopRows(day) {
  return GEAR.map((g) => {
    const tier = day.gear[g.id];
    const maxed = tier >= g.tiers.length - 1;
    return {
      gear: g, tier, current: g.tiers[tier],
      next: maxed ? null : g.tiers[tier + 1],
      price: maxed ? null : g.prices[tier + 1],
      affordable: !maxed && day.coins >= g.prices[tier + 1],
    };
  });
}

export function buyGear(day, gearId) {
  const row = shopRows(day).find((r) => r.gear.id === gearId);
  if (!row || row.next === null) { say(day, 'That gear is already the finest on the lake.', 2.2); sfx.denied(); return false; }
  if (day.coins < row.price) {
    say(day, `${row.next} costs ${row.price} coins — the lake owes you ${row.price - day.coins} more.`, 2.8);
    sfx.denied();
    return false;
  }
  day.coins -= row.price;
  day.gear[gearId] += 1;
  say(day, `${row.next} in hand. ${row.gear.blurb}`, 3);
  sfx.buy();
  return true;
}
