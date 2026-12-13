// Ember Cove — the cove's contents: species, spots, gear, weather.
// Everything the simulation needs to know about *what* lives here,
// kept apart from how it behaves or how it is drawn.

export const SPOTS = [
  {
    id: 'shallows', name: 'The Shallows',
    blurb: 'Warm sand, quick nibbles',
    zone: [0.08, 0.38],          // slice of cast power that lands here
    biteDelay: [1.6, 3.4],       // seconds until interest
    depth: 0.45,                 // how deep the bobber rides (0..1 of water)
  },
  {
    id: 'kelp', name: 'Kelp Beds',
    blurb: 'Green towers, striped hunters',
    zone: [0.38, 0.68],
    biteDelay: [2.4, 4.6],
    depth: 0.62,
  },
  {
    id: 'channel', name: 'Deep Channel',
    blurb: 'Cold water, heavy shadows',
    zone: [0.68, 1.0],
    biteDelay: [3.2, 6.2],
    depth: 0.85,
  },
];

// phases: dawn 06-08, morning 08-11, noon 11-15, afternoon 15-18, dusk 18-20
export const PHASES = [
  { id: 'dawn',      label: 'Dawn',      from: 6,  to: 8 },
  { id: 'morning',   label: 'Morning',   from: 8,  to: 11 },
  { id: 'noon',      label: 'Midday',    from: 11, to: 15 },
  { id: 'afternoon', label: 'Afternoon', from: 15, to: 18 },
  { id: 'dusk',      label: 'Dusk',      from: 18, to: 20 },
];

export function phaseAt(hour) {
  for (const p of PHASES) if (hour >= p.from && hour < p.to) return p;
  return PHASES[PHASES.length - 1];
}

// weights: [shallows, kelp, channel] base appetite per spot.
// hours: appetite multiplier per phase id (missing = 1).
// fight: how hard it runs (0..1). price: coins per kilo.
export const SPECIES = [
  {
    id: 'minnow', name: 'Glass Minnow', rarity: 'Common',
    weights: [10, 4, 1], kg: [0.08, 0.35], price: 26, fight: 0.12,
    body: '#bfe3ea', belly: '#eefbfd', fin: '#7fb8c9', pattern: 'plain',
    shape: 0.32, flavor: 'Almost see-through. The cove in miniature.',
  },
  {
    id: 'perch', name: 'Ember Perch', rarity: 'Common',
    weights: [8, 7, 2], kg: [0.3, 1.1], price: 34, fight: 0.3,
    body: '#e8842c', belly: '#ffd9a0', fin: '#b34d12', pattern: 'bars',
    shape: 0.5, flavor: 'Burns orange where the sun hits the shallows.',
  },
  {
    id: 'carp', name: 'Mudwhisker Carp', rarity: 'Common',
    weights: [5, 5, 4], kg: [0.8, 2.6], price: 30, fight: 0.42,
    body: '#8a6b42', belly: '#d9c096', fin: '#5f4726', pattern: 'scales',
    shape: 0.55, whiskers: true, flavor: 'Slow, stubborn, and heavier than it looks.',
  },
  {
    id: 'darter', name: 'Kelp Darter', rarity: 'Uncommon',
    weights: [1, 9, 3], kg: [0.4, 1.4], price: 52, fight: 0.55,
    body: '#2e8b6e', belly: '#cdeeda', fin: '#17604a', pattern: 'stripes',
    shape: 0.38, flavor: 'A green arrow between the kelp towers.',
  },
  {
    id: 'trout', name: 'Cinder Trout', rarity: 'Uncommon',
    weights: [2, 6, 6], kg: [0.6, 2.2], price: 64, fight: 0.62,
    body: '#5b7d99', belly: '#f2d7c4', fin: '#33506b', pattern: 'spots',
    shape: 0.44, flavor: 'Ash-grey back, ember speckles, strong opinions.',
  },
  {
    id: 'catfish', name: 'Dusk Catfish', rarity: 'Rare',
    weights: [1, 3, 7], hours: { dawn: 1.6, dusk: 2.2, noon: 0.4 },
    kg: [1.8, 5.5], price: 58, fight: 0.74,
    body: '#46536e', belly: '#aebad2', fin: '#2c3750', pattern: 'plain',
    shape: 0.52, whiskers: true, flavor: 'It wakes when the lanterns come on.',
  },
  {
    id: 'eel', name: 'Lantern Eel', rarity: 'Rare',
    weights: [0, 2, 6], hours: { dawn: 1.4, dusk: 2.6, noon: 0.25, morning: 0.6 },
    kg: [0.9, 3.2], price: 96, fight: 0.8,
    body: '#274b5c', belly: '#ffe9a8', fin: '#12303f', pattern: 'glow',
    shape: 0.26, long: true, flavor: 'A ribbon of lamplight in cold water.',
  },
  {
    id: 'koi', name: 'Crown Koi', rarity: 'Legendary',
    weights: [1.2, 1.2, 1.2], hours: { dawn: 1.8, dusk: 1.8, noon: 0.5 },
    kg: [1.2, 4.0], price: 150, fight: 0.68,
    body: '#f4ead8', belly: '#fffaf0', fin: '#d96a2b', pattern: 'patches',
    shape: 0.5, flavor: 'White and vermilion. The harbor talks about this one.',
  },
  {
    id: 'ray', name: 'Harbor Ray', rarity: 'Legendary',
    weights: [0, 1, 3.2], hours: { afternoon: 1.5, dusk: 1.6, dawn: 0.6 },
    kg: [3.5, 9.0], price: 88, fight: 0.92,
    body: '#6d5a7e', belly: '#d8cde6', fin: '#483a5c', pattern: 'spots',
    shape: 0.72, wide: true, flavor: 'A slow wing over the channel floor.',
  },
  {
    id: 'boot', name: 'Old Boot', rarity: 'Junk',
    weights: [1.4, 0.8, 0.5], kg: [0.5, 0.9], price: 2, fight: 0.05,
    body: '#6e5136', belly: '#4c3823', fin: '#3c2b19', pattern: 'boot',
    shape: 0.5, flavor: 'Size nine. The cove keeps its secrets.',
  },
];

export const RARITY_COLORS = {
  Common: '#5a7a68', Uncommon: '#1d7a8c', Rare: '#7a3fa0',
  Legendary: '#c96a00', Junk: '#8a7a5c',
};

export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: '🎣',
    tiers: [
      { name: 'Bamboo Pole', note: 'It bends. Mostly the right way.' },
      { name: 'Harbor Rod', note: 'Longer casts, quicker winding.' },
      { name: 'Carbon Rod', note: 'Feather-light, stubborn-strong.' },
      { name: 'Lantern Rod', note: 'The tip glows. Fish notice.' },
    ],
    prices: [90, 220, 480],
  },
  {
    id: 'line', name: 'Line', icon: '🧵',
    tiers: [
      { name: 'Twine', note: 'Snaps if you bully it.' },
      { name: 'Braided Line', note: 'Forgives a hard run.' },
      { name: 'Harbor Silk', note: 'Thin, and very hard to break.' },
      { name: 'Emberwire', note: 'Runs bounce off it.' },
    ],
    prices: [80, 200, 440],
  },
  {
    id: 'lure', name: 'Lure', icon: '✨',
    tiers: [
      { name: 'Bread Crumb', note: 'Honest. Uninspiring.' },
      { name: 'Copper Spoon', note: 'Flashes in the green water.' },
      { name: 'Glow Bead', note: 'Dusk fish cannot resist.' },
      { name: 'Ember Lure', note: 'Rare shadows turn toward it.' },
    ],
    prices: [70, 180, 420],
  },
];

export const WEATHERS = [
  { id: 'calm',   label: 'Calm',   biteMul: 1.0,  tensionMul: 1.0,  note: 'Glass water. Everything is listening.' },
  { id: 'breeze', label: 'Breeze', biteMul: 0.9,  tensionMul: 1.08, note: 'A chop on the surface hides your line.' },
  { id: 'rain',   label: 'Rain',   biteMul: 0.78, tensionMul: 0.94, note: 'Rain rings the cove. Fish feed boldly.' },
  { id: 'gold',   label: 'Golden', biteMul: 0.85, tensionMul: 1.0,  note: 'A golden hour that lasts all day.' },
];

// Gear effects, indexed by tier 0..3.
export const ROD_REEL = [1.0, 1.22, 1.45, 1.7];       // winding speed
export const ROD_CAST = [1.0, 1.1, 1.2, 1.32];       // cast distance
export const LINE_SAFE = [62, 74, 86, 100];           // tension the line shrugs off
export const LURE_BITE = [1.0, 0.86, 0.72, 0.58];     // wait multiplier
export const LURE_RARE = [1.0, 1.25, 1.6, 2.1];       // rare appetite multiplier

export const DAY_START = 6;      // 06:00
export const DAY_END = 20;       // 20:00, lantern time
export const MINUTES_PER_SECOND = 2.2;  // a day lasts about six and a half minutes
export const DAY_GOAL = 250;     // coins to call the day a good one
