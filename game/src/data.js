// Static content: the nine regions of the pass, the three quests, the gear, the beasts
// and the words the game speaks. No rules live here, only names and text.

// The nine regions, in climbing order. `theme` picks the terrain the generator scatters.
export const REGIONS = [
  { name: 'Foothill Meadow', theme: 'meadow', blurb: 'Grass, one last fence, the smell of rain.' },
  { name: 'Pine Switchbacks', theme: 'pine', blurb: 'The trail zig-zags up through black pines.' },
  { name: 'Cairn of the First Call', theme: 'cairn', blurb: 'A stone cairn. Someone carved a warning here.' },
  { name: 'The Long Traverse', theme: 'traverse', blurb: 'A narrow ledge. One wrong step is a long fall.' },
  { name: 'Icefall Steps', theme: 'ice', blurb: 'Blue ice, old ropes frozen into it.' },
  { name: 'Sunken Chapel', theme: 'chapel', blurb: 'A chapel sunk to its windows in snow.' },
  { name: 'The Bell Hollow', theme: 'hollow', blurb: 'A hollow where a bell once rang. It is silent now.' },
  { name: "Crows' Roost", theme: 'roost', blurb: 'Black birds watch from every dead branch.' },
  { name: 'The Summit Door', theme: 'summit', blurb: 'A stone door in the rock. The mountain waits.' },
];

// The pass is a chain 1-2-...-9, plus two old shortcuts a careful climber can use.
export const LINKS = [
  [0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8],
  [2, 4], // the old goat trail: Cairn straight to the Icefall Steps
  [5, 7], // the crow's shortcut: Chapel roof to the Roost
];

export const QUEST_TYPES = {
  relic: {
    id: 'relic',
    verb: 'RECOVER THE RELIC',
    title: 'The Silent Bell',
    site: 'The Bell Hollow',
    siteRegion: 6, // 0-based: region 7
    clue: 'The cairn says: THE BELL FELL WHERE THE HOLLOW HOLDS ITS BREATH. Seek region 7, the Bell Hollow.',
    need: 'lantern',
    needText: 'You need the LANTERN to see it in the dark of the hollow.',
    resolve: 'You lift the Silent Bell from the snow. It is cold, and heavier than a bell should be. The mountain goes quiet, as if listening.',
    done: 'Relic recovered. Now get down the mountain alive.',
  },
  curse: {
    id: 'curse',
    verb: 'BREAK THE CURSE',
    title: 'The Sunken Chapel',
    site: 'Sunken Chapel',
    siteRegion: 5, // region 6
    clue: 'The cairn says: THE CURSE SLEEPS IN THE CHAPEL THAT SANK. Seek region 6, the Sunken Chapel.',
    need: 'herbs',
    needText: 'You need the HERB POUCH to break the curse without paying in blood.',
    resolve: 'You burn the herbs on the chapel step. The black frost peels off the stones like old paint. Somewhere below, a bell tolls once.',
    done: 'Curse broken. Now get down the mountain alive.',
  },
  beast: {
    id: 'beast',
    verb: 'DRIVE OUT THE BEAST',
    title: 'The Grey Maw',
    site: "Crows' Roost",
    siteRegion: 7, // region 8
    clue: "The cairn says: THE MAW NESTS WHERE THE CROWS KEEP WATCH. Seek region 8, the Crows' Roost.",
    need: 'rope',
    needText: 'You need the ROPE to snare the Maw — bare hands will not do.',
    resolve: 'You snare the Grey Maw with the rope and drive it shrieking off the roost. The crows scatter, then settle, quiet for the first time.',
    done: 'Beast driven out. Now get down the mountain alive.',
  },
};

export const QUEST_ORDER = ['relic', 'curse', 'beast'];

export const GEAR = {
  piton: { id: 'piton', name: 'Piton', glyph: '!', blurb: 'An iron piton. Lets you PIN a lunging beast — and cross a crevasse with rope.' },
  rope: { id: 'rope', name: 'Rope', glyph: '!', blurb: 'Thirty feet of good rope. Cross crevasses, snare the Maw.' },
  lantern: { id: 'lantern', name: 'Lantern', glyph: '!', blurb: 'A storm lantern. Dark ground is passable, and the relic can be seen.' },
  crampons: { id: 'crampons', name: 'Crampons', glyph: '!', blurb: 'Steel teeth for your boots. Ice no longer bites.' },
  herbs: { id: 'herbs', name: 'Herb Pouch', glyph: '!', blurb: 'Bitter mountain herbs. Break a curse, or staunch a wound (+4 HP, once).' },
};

// Where each piece of gear waits, by region index (0-based).
export const GEAR_PLACEMENT = [
  { gear: 'piton', region: 1 },
  { gear: 'rope', region: 2 },
  { gear: 'lantern', region: 3 },
  { gear: 'crampons', region: 4 },
  { gear: 'herbs', region: 5 },
];

export const BEASTS = {
  goat: {
    id: 'goat', name: 'Mountain Goat', glyph: 'g', hp: 1,
    intro: 'A mountain goat lowers its horns and paws the ledge. It will not move aside.',
    loot: 'It leaves a tuft of coarse hair and a clear trail. (+1 herb)',
  },
  wraith: {
    id: 'wraith', name: 'Snow Wraith', glyph: 'w', hp: 1,
    intro: 'A snow wraith uncoils from the drift — cold that walks like a person.',
    loot: 'The wraith melts into clean water. (+2 HP)',
  },
  troll: {
    id: 'troll', name: 'Rock Troll', glyph: 'T', hp: 1,
    intro: 'A rock troll unfolds itself from the boulders, slow and certain.',
    loot: 'Behind it: a cache of dried meat. (+3 HP)',
  },
  maw: {
    id: 'maw', name: 'The Grey Maw', glyph: 'B', hp: 1,
    intro: 'THE GREY MAW rises from the nest — all teeth, all hunger, the beast the whole pass fears.',
    loot: 'The roost is yours.',
  },
};

// One encounter, four priced ways out. The costs are the game: every option is legal,
// every option costs something different, and the cheapest in HP is never free.
export const ENCOUNTER_OPTIONS = [
  {
    key: '1', name: 'STRIKE', cost: '−3 HP',
    text: 'Meet it head-on. You win, you keep the loot — but it gets its horns in first.',
  },
  {
    key: '2', name: 'SHOVE', cost: 'LOSE THE LOOT + the span collapses',
    text: 'Shove it off the ledge. It dies — and the span it stood on goes with it. No loot, and that way is rubble now.',
  },
  {
    key: '3', name: 'PIN', cost: '−1 PITON (you carry {pitons})',
    text: 'Drive a piton through its lunge and pin it to the rock. No blood, no damage — but the piton stays in the mountain.',
  },
  {
    key: '4', name: 'STEP AWAY', cost: '−1 HP, it stays',
    text: 'Give ground. You stumble into the rockfall behind you — and the beast is still there, waiting.',
  },
];

export const DEATH_LINES = [
  'The mountain does not hurry. It simply waits, and you do not get up.',
  'Snow covers the trail behind you. Nobody will find the footprints.',
  'The pass keeps what it takes.',
];

export const CREDITS = 'WHEN THE MOUNTAIN CALLS — an original ASCII roguelike. ASCII art drawn in code; no art pack used. By WaterRainCat’s muse. MIT.';
