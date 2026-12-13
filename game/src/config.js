// config.js — Lantern Tide constants: the lake's spots, times of day and gear.
// One clear job: the numbers every other module reads, nothing that moves.

export const VIEW = { w: 1280, h: 720, waterY: 302, dockEndX: 318 };
export const ANGLER = { x: 226, feetY: 302, handX: 262, handY: 196 };

export const TIMES = [
  { id: 'dawn',  label: 'Dawn',  sky: ['#2e4a6b', '#e8906a', '#ffd9a0'], sun: [1010, 238], sunR: 46, sunCol: '#ffdf9e',
    water: ['#2f7d8c', '#175263', '#0b2f42'], glow: 'rgba(255,190,120,', dark: 0.12 },
  { id: 'noon',  label: 'Noon',  sky: ['#3d8fc4', '#8fd0e8', '#dff4f2'], sun: [1020, 92],  sunR: 40, sunCol: '#fff6cf',
    water: ['#35a3b4', '#1b7285', '#0e4356'], glow: 'rgba(210,245,255,', dark: 0 },
  { id: 'dusk',  label: 'Dusk',  sky: ['#33275e', '#b84a6e', '#ffb36b'], sun: [980, 262],  sunR: 58, sunCol: '#ffb36b',
    water: ['#3a6d8f', '#1d4a68', '#0d2c46'], glow: 'rgba(255,160,90,', dark: 0.28 },
  { id: 'night', label: 'Night', sky: ['#060d26', '#12264a', '#274b6e'], sun: [1046, 96],  sunR: 34, sunCol: '#f4ecd2',
    water: ['#1d4d66', '#10344c', '#071e30'], glow: 'rgba(160,210,255,', dark: 0.52 },
];

export const SPOTS = [
  { id: 'shallows', label: 'Lantern Shallows', depth: 'shallow', castBonus: 0,
    note: 'Warm shallows by the dock. Small fish, quick bites.', hill: '#2c5a52', reed: 0.5 },
  { id: 'reedbend', label: 'Reed Bend', depth: 'mid', castBonus: 60,
    note: 'Reeds hide pike and perch. Longer casts reach the channel.', hill: '#24504a', reed: 1 },
  { id: 'deep', label: 'Moonlit Deep', depth: 'deep', castBonus: 120,
    note: 'Cold deep water. Catfish, sturgeon — and something older.', hill: '#1b3d44', reed: 0.25 },
];

export const GEAR = [
  { id: 'rod',  label: 'Rod',  tiers: ['Bamboo Rod', 'Cedar Rod', 'Lanternwood Rod', 'Tideglass Rod'],
    prices: [0, 60, 160, 380], blurb: 'Longer casts, gentler tension spikes.' },
  { id: 'line', label: 'Line', tiers: ['Hemp Line', 'Braided Line', 'Silverthread', 'Moonthread'],
    prices: [0, 50, 140, 320], blurb: 'Holds more tension before it snaps.' },
  { id: 'lure', label: 'Lure', tiers: ['Bread Crumb', 'Firefly Lure', 'Pearl Spoon', 'Lantern Lure'],
    prices: [0, 70, 180, 420], blurb: 'Faster bites, rarer fish take notice.' },
];

export const DAY_CASTS = 14;          // casts before the day is tallied
export const DAY_GOAL_COINS = 400;    // what a great day is worth
export const TENSION_SAFE = 0.72;     // above this the line sings red

export function gearStats(owned) {
  return {
    castReach: 0.62 + owned.rod * 0.13,          // fraction of the lake a full cast reaches
    tensionCap: 1 + owned.line * 0.22,           // line strength multiplier
    spikeSoftness: 1 - owned.rod * 0.16,         // rod absorbs run spikes
    biteSpeed: 1 + owned.lure * 0.28,            // bites come sooner
    rarityLuck: owned.lure * 0.55,               // rare species weight bonus
  };
}
