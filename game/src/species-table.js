// species-table.js — every fish in Duskwater, drawn from these rows.
// Spot and time weights decide who bites; colours and patterns decide how
// each species reads in the water and on the line.

export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', rarity: 'common', kg: [0.1, 0.5], price: 4,
    body: '#cfe8ea', belly: '#f4fbfb', fin: '#9fc9cf', pattern: 'shine', len: 0.55, fight: 0.25,
    spots: { shallows: 10, reedbend: 6, deep: 2 }, times: { dawn: 8, noon: 10, dusk: 6, night: 2 },
    note: 'Translucent enough to read a lantern through.' },
  { id: 'ember-perch', name: 'Ember Perch', rarity: 'common', kg: [0.4, 1.6], price: 11,
    body: '#e8763a', belly: '#ffd9a8', fin: '#b84a24', pattern: 'stripes', len: 0.8, fight: 0.45,
    spots: { shallows: 8, reedbend: 9, deep: 2 }, times: { dawn: 10, noon: 6, dusk: 10, night: 1 },
    note: 'Bars like cooling coals; boldest at first and last light.' },
  { id: 'pearl-trout', name: 'Pearl Trout', rarity: 'uncommon', kg: [0.8, 2.8], price: 24,
    body: '#7fb6c9', belly: '#fdf3e3', fin: '#e8a0b4', pattern: 'rainbow', len: 1.0, fight: 0.7,
    spots: { shallows: 3, reedbend: 7, deep: 5 }, times: { dawn: 9, noon: 4, dusk: 8, night: 1 },
    note: 'A rainbow flank that only shows when it turns.' },
  { id: 'reed-pike', name: 'Reed Pike', rarity: 'uncommon', kg: [1.2, 4.5], price: 32,
    body: '#4d7d4a', belly: '#d8e6b8', fin: '#33542f', pattern: 'spots', len: 1.45, fight: 0.95, long: true,
    spots: { shallows: 1, reedbend: 10, deep: 3 }, times: { dawn: 7, noon: 8, dusk: 7, night: 2 },
    note: 'A green arrow among the reeds. Runs hard, rests short.' },
  { id: 'lantern-koi', name: 'Lantern Koi', rarity: 'rare', kg: [1.5, 5.0], price: 68,
    body: '#f6ead8', belly: '#fffaf0', fin: '#e8b04a', pattern: 'koi', len: 1.15, fight: 0.8, glow: '#ffbe5a',
    spots: { shallows: 4, reedbend: 4, deep: 4 }, times: { dawn: 3, noon: 1, dusk: 9, night: 8 },
    note: 'Carries a coal of light under its scales.' },
  { id: 'moon-catfish', name: 'Moon Catfish', rarity: 'rare', kg: [2.5, 9.0], price: 85,
    body: '#33506e', belly: '#a8c4d8', fin: '#22384e', pattern: 'whiskers', len: 1.35, fight: 1.15,
    spots: { shallows: 0, reedbend: 3, deep: 10 }, times: { dawn: 1, noon: 0, dusk: 5, night: 12 },
    note: 'Whiskers first, opinions later. Only wakes at night.' },
  { id: 'duskwater-sturgeon', name: 'Duskwater Sturgeon', rarity: 'epic', kg: [6, 18], price: 170,
    body: '#6b7d84', belly: '#cfd8d4', fin: '#46565e', pattern: 'armor', len: 1.8, fight: 1.5, long: true,
    spots: { shallows: 0, reedbend: 1, deep: 8 }, times: { dawn: 4, noon: 2, dusk: 7, night: 7 },
    note: 'Armoured, ancient, and in no hurry at all.' },
  { id: 'old-lanternback', name: 'Old Lanternback', rarity: 'legendary', kg: [14, 26], price: 420,
    body: '#2e4a5e', belly: '#e8d9b0', fin: '#c98a3a', pattern: 'lanternback', len: 2.2, fight: 1.9, glow: '#ffd27a',
    spots: { shallows: 0, reedbend: 0, deep: 3 }, times: { dawn: 0, noon: 0, dusk: 4, night: 9 },
    note: 'The lake keeps one lantern of its own. This is it.' },
];

export const RARITY_COL = {
  common: '#b8d8d0', uncommon: '#7fd8a8', rare: '#6ab8ff', epic: '#c89aff', legendary: '#ffd27a',
};

// Pick who bites: spot × time weight, nudged toward rarer fish by a better lure.
export function pickSpecies(rng, spotId, timeId, rarityLuck) {
  const rows = SPECIES.map((s) => {
    const base = (s.spots[spotId] || 0) * (s.times[timeId] || 0);
    const rareBoost = s.rarity === 'common' ? 1 : 1 + rarityLuck * (s.rarity === 'legendary' ? 1.6 : 1);
    return { s, w: base * rareBoost };
  }).filter((r) => r.w > 0);
  let total = rows.reduce((a, r) => a + r.w, 0);
  let roll = rng() * total;
  for (const r of rows) { roll -= r.w; if (roll <= 0) return r.s; }
  return rows[rows.length - 1].s;
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.kg;
  const t = Math.pow(rng(), 1.6); // most fish modest, a few are stories
  return Math.round((lo + (hi - lo) * t) * 10) / 10;
}

export function priceFor(species, kg) {
  const mid = (species.kg[0] + species.kg[1]) / 2;
  return Math.max(1, Math.round(species.price * (0.55 + 0.75 * (kg / mid))));
}
