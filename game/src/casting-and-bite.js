// casting-and-bite.js — the cast, the wait, and reading the water:
// small nibbles dip the bobber a little; only the true bite pulls it under
// with a gold ring. Striking at a nibble scares the fish away.

import { VIEW, gearStats } from './config.js';
import { pickSpecies } from './species-table.js';
import { addRipple, addSplash, say, spotOf, timeOf } from './lake-world.js';
import { sfx } from './audio-synth.js';

export function beginCharge(day) {
  day.phase = 'charging';
  day.cast = { power: 0, dir: 1, x: 0, y: 0, vx: 0, vy: 0, bobberX: 0, bobberDip: 0, sunk: false };
  sfx.castCharge();
}

export function updateCharge(day, dt) {
  const c = day.cast;
  c.power += c.dir * dt * 1.15;
  if (c.power >= 1) { c.power = 1; c.dir = -1; }
  if (c.power <= 0) { c.power = 0; c.dir = 1; }
}

// Where a cast of this power lands: farther casts reach deeper, rarer water.
export function castTargetX(day, power) {
  const stats = gearStats(day.gear);
  const reach = 430 + power * (760 * stats.castReach) + spotOf(day).castBonus;
  return Math.min(1215, reach);
}

export function releaseCast(day) {
  const c = day.cast;
  const targetX = castTargetX(day, c.power);
  c.x = 292; c.y = 168;
  const flight = 0.85 + c.power * 0.45;
  c.vx = (targetX - c.x) / flight;
  c.vy = (VIEW.waterY - c.y) / flight - 0.5 * 620 * flight;
  c.targetX = targetX;
  day.phase = 'castFly';
  sfx.castThrow();
}

export function updateCastFly(day, dt) {
  const c = day.cast;
  c.vy += 620 * dt;
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  if (c.y >= VIEW.waterY && c.vy > 0) {
    c.bobberX = c.x;
    c.y = VIEW.waterY;
    landBobber(day);
  }
}

function landBobber(day) {
  const stats = gearStats(day.gear);
  const depth = Math.min(1, Math.max(0, (day.cast.bobberX - 430) / 760));
  day.phase = 'waiting';
  day.bite = {
    species: pickSpecies(day.rng, spotOf(day).id, timeOf(day).id, stats.rarityLuck + depth * 0.5),
    // Deeper water and a better lure: sooner bites, but warier fish nibble more.
    wait: (2.2 + day.rng() * 4.2) / stats.biteSpeed,
    nibblesLeft: day.rng() < 0.75 ? 1 + Math.floor(day.rng() * 3) : 0,
    state: 'waiting', timer: 0, window: 0,
  };
  day.bite.timer = day.bite.wait * (day.bite.nibblesLeft ? 0.45 : 1);
  addSplash(day, day.cast.bobberX, 0.55);
  sfx.plip();
  say(day, depth > 0.72 ? 'Deep water. Something old could find that…' : 'Watch the bobber. Nibbles tease — the true bite pulls under.', 3);
}

export function updateWaiting(day, dt) {
  const b = day.bite;
  const c = day.cast;
  c.bobberDip = Math.max(0, c.bobberDip - dt * 26);
  b.timer -= dt;
  if (b.state === 'waiting' && b.timer <= 0) {
    if (b.nibblesLeft > 0) {
      b.nibblesLeft -= 1;
      b.state = 'nibble';
      b.window = 0.55;
      c.bobberDip = 7;                       // a teasing dip, ring stays pale
      addRipple(day, c.bobberX);
      sfx.nibble();
    } else {
      b.state = 'trueBite';
      b.window = 0.95;                       // the strike window
      c.bobberDip = 22;                      // pulled right under, gold ring
      c.sunk = true;
      addRipple(day, c.bobberX, true);
      addSplash(day, c.bobberX, 0.7);
      sfx.trueBite();
      day.phase = 'bite';
    }
  } else if (b.state === 'nibble') {
    b.window -= dt;
    if (b.window <= 0) {
      b.state = 'waiting';
      b.timer = (0.9 + day.rng() * 1.8) / gearStats(day.gear).biteSpeed;
    }
  }
}

export function updateBiteWindow(day, dt) {
  const b = day.bite;
  b.window -= dt;
  if (b.window <= 0) {
    // Too slow: it spits the lure and is gone.
    day.escaped += 1;
    day.cast.sunk = false;
    say(day, 'Too slow — it spat the lure and slipped away.', 2.6);
    sfx.strikeMiss();
    return 'escaped';
  }
  return null;
}

// Pressing during the wait: strike. Only the true bite hooks a fish.
export function strike(day) {
  const b = day.bite;
  if (day.phase === 'bite' && b.state === 'trueBite') return 'hooked';
  if (day.phase === 'waiting') {
    day.escaped += 1;
    say(day, b.state === 'nibble'
      ? 'That was only a nibble — you scared it off. Wait for the bobber to go under!'
      : 'You struck at empty water. Patience…', 3);
    sfx.strikeMiss();
    return 'scared';
  }
  return null;
}
