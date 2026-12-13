// The lake's fish and the dockside shop's gear. Every species has its own silhouette,
// colours, size range, base value, fighting strength, and the water it prefers, so the
// spot you cast to and the hour you fish genuinely change what takes the bait.

export const ZONE_SHALLOWS = 0; // near the dock: small, quick, plentiful
export const ZONE_MIDWATER = 1; // open water: the steady earners
export const ZONE_DEEP = 2; // far and deep: heavy fighters and the rare ones

export const SPECIES = [
  {
    id: 'pebble-perch',
    name: 'Pebble Perch',
    zones: [ZONE_SHALLOWS, ZONE_MIDWATER],
    weight: 30,
    minCm: 14,
    maxCm: 30,
    valuePerCm: 0.55,
    fight: 0.35,
    body: '#c8a24a',
    belly: '#f2dfae',
    fin: '#8a6a26',
    pattern: 'bars',
    blurb: 'A dockside regular with pebble-gold flanks.',
  },
  {
    id: 'sunspill-trout',
    name: 'Sunspill Trout',
    zones: [ZONE_SHALLOWS, ZONE_MIDWATER],
    weight: 24,
    minCm: 22,
    maxCm: 46,
    valuePerCm: 0.9,
    fight: 0.55,
    body: '#7fb069',
    belly: '#eef3d8',
    fin: '#4c7a3f',
    pattern: 'speckle',
    blurb: 'Speckled like light through pine branches.',
  },
  {
    id: 'mirror-carp',
    name: 'Mirror Carp',
    zones: [ZONE_MIDWATER],
    weight: 16,
    minCm: 30,
    maxCm: 58,
    valuePerCm: 1.05,
    fight: 0.7,
    body: '#d9a05b',
    belly: '#f7e3bd',
    fin: '#a06a2c',
    pattern: 'scales',
    blurb: 'Scales big as coins, temper to match.',
  },
  {
    id: 'ember-salmon',
    name: 'Ember Salmon',
    zones: [ZONE_MIDWATER, ZONE_DEEP],
    weight: 12,
    minCm: 38,
    maxCm: 72,
    valuePerCm: 1.6,
    fight: 0.9,
    body: '#e07a5f',
    belly: '#fbe3d3',
    fin: '#a84a32',
    pattern: 'glow',
    blurb: 'Runs the inlet at first light, ember-red.',
  },
  {
    id: 'frost-pike',
    name: 'Frost Pike',
    zones: [ZONE_DEEP],
    weight: 8,
    minCm: 45,
    maxCm: 88,
    valuePerCm: 1.9,
    fight: 1.15,
    body: '#7d9bb3',
    belly: '#e8f1f6',
    fin: '#4a6a82',
    pattern: 'chevrons',
    blurb: 'A pale ambush hunter from the cold drop-off.',
  },
  {
    id: 'velvet-eel',
    name: 'Velvet Eel',
    zones: [ZONE_DEEP, ZONE_MIDWATER],
    weight: 6,
    minCm: 50,
    maxCm: 95,
    valuePerCm: 2.2,
    fight: 1.05,
    body: '#5b4a7a',
    belly: '#cdbfe8',
    fin: '#3c2f55',
    pattern: 'ribbon',
    blurb: 'Silk-dark, strong as a wet rope.',
  },
  {
    id: 'aurora-koi',
    name: 'Aurora Koi',
    zones: [ZONE_DEEP],
    weight: 1.6,
    minCm: 40,
    maxCm: 80,
    valuePerCm: 6.5,
    fight: 1.3,
    body: '#e8eef7',
    belly: '#ffffff',
    fin: '#b7a6e8',
    pattern: 'aurora',
    blurb: 'The lake legend: ribbon fins, dawn colours.',
  },
];

/** Roll one hooked fish for a cast into `zone` at `dayFrac` (0 dawn .. 1 golden hour). */
export function rollFish(random, zone, dayFrac, lureTier) {
  const pool = [];
  let total = 0;
  for (const sp of SPECIES) {
    if (!sp.zones.includes(zone)) continue;
    let w = sp.weight;
    // Dawn and golden hour wake the big fish; midday favours the small ones.
    const prime = 1 - Math.abs(dayFrac - 0.5) * 2; // 0 at noon, 1 at the day's edges
    if (sp.fight >= 0.9) w *= 0.55 + prime * 1.15;
    if (sp.id === 'aurora-koi') w *= 0.5 + prime * 1.6 + lureTier * 0.9;
    pool.push({ sp, w });
    total += w;
  }
  let roll = random.next() * total;
  let chosen = pool[pool.length - 1].sp;
  for (const entry of pool) {
    roll -= entry.w;
    if (roll <= 0) {
      chosen = entry.sp;
      break;
    }
  }
  // Sizes skew small; a trophy is the top of the range.
  const sizeFrac = Math.pow(random.next(), 1.6);
  const cm = Math.round((chosen.minCm + sizeFrac * (chosen.maxCm - chosen.minCm)) * 10) / 10;
  const value = Math.max(3, Math.round(cm * chosen.valuePerCm * (0.85 + sizeFrac * 0.5)));
  return { species: chosen, cm, value, sizeFrac };
}

// The shop: three upgrade tracks, three tiers each. Prices are in coins earned by selling
// the day's catch automatically at the dock (each catch banks its value at once).
export const GEAR = [
  {
    id: 'rod',
    name: 'Rod',
    tiers: [
      { name: 'Cedar Starter', price: 0, note: 'Reel speed x1.0' },
      { name: 'Birch Flex', price: 60, note: 'Reel speed x1.3, longer casts' },
      { name: 'Carbon Alpine', price: 160, note: 'Reel speed x1.65, longest casts' },
    ],
  },
  {
    id: 'line',
    name: 'Line',
    tiers: [
      { name: 'Twine 6 lb', price: 0, note: 'Snaps at 100% tension' },
      { name: 'Braided 12 lb', price: 55, note: 'Snaps at 125% tension' },
      { name: 'Glacier Mono 20 lb', price: 150, note: 'Snaps at 155% tension' },
    ],
  },
  {
    id: 'lure',
    name: 'Lure',
    tiers: [
      { name: 'Plain Hook', price: 0, note: 'Patient bites' },
      { name: 'Copper Spoon', price: 50, note: 'Faster bites, keener fish' },
      { name: 'Aurora Spinner', price: 140, note: 'Fastest bites, rare fish stir' },
    ],
  },
];
