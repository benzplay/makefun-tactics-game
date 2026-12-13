// Bannerfall of the Ashen Vale — all names, maps and numbers are original.
// A three-battle tactics campaign: six named heroes against the Ashen Host.

export const W = 1280, H = 720;
export const COLS = 12, ROWS = 9, TILE = 64;
export const BOARD_X = 24, BOARD_Y = 96;

// Terrain: move cost to enter, defence bonus, and what the tile does.
export const TERRAIN = {
  '.': { name: 'Meadow', cost: 1, def: 0, note: 'Open ground.' },
  'r': { name: 'Old Road', cost: 1, def: 0, note: 'Firm footing, no cover.' },
  'f': { name: 'Pinewood', cost: 2, def: 2, note: '+2 DEF, slow going.' },
  'h': { name: 'High Hill', cost: 2, def: 1, note: '+1 DEF, +1 range for bows & spells.' },
  'w': { name: 'River', cost: 99, def: 0, note: 'Impassable water.' },
  'b': { name: 'Bridge', cost: 1, def: 0, note: 'The only way across.' },
  't': { name: 'Watchtower', cost: 2, def: 3, note: '+3 DEF, +1 range for bows & spells.' },
  'g': { name: 'Gatehouse', cost: 1, def: 2, note: '+2 DEF. Heals 4 HP each dawn.' },
  'a': { name: 'Ash Field', cost: 1, def: 0, note: 'Burnt earth. -1 DEF, the Host loves it.' },
};

// Hero classes: every one moves, hits and helps differently.
export const HEROES = [
  { id: 'rowan', name: 'Rowan', cls: 'Banner Knight', hp: 40, atk: 13, def: 7, move: 4, range: [1, 1], spd: 7,
    ability: 'Shield Wall', abilityNote: 'Allies beside Rowan gain +3 DEF for a round.', color: '#3f7fbf', trim: '#ffd76a' },
  { id: 'wren', name: 'Wren', cls: 'Longbow Scout', hp: 26, atk: 12, def: 3, move: 5, range: [2, 3], spd: 11,
    ability: 'Arrow Volley', abilityNote: 'Rain arrows on a 3x3 patch at range 2-4.', color: '#4d9e57', trim: '#e8f3c8' },
  { id: 'mira', name: 'Mira', cls: 'Ember Mage', hp: 24, atk: 15, def: 2, move: 4, range: [1, 2], spd: 8,
    ability: 'Cinderburst', abilityNote: 'Explode a tile and its neighbours at range 1-3.', color: '#8a4fc9', trim: '#ffb36a' },
  { id: 'tomas', name: 'Tomas', cls: 'Field Cleric', hp: 28, atk: 9, def: 4, move: 4, range: [1, 2], spd: 6,
    ability: 'Dawn Mend', abilityNote: 'Heal an ally for 14 HP at range 0-3.', color: '#e6e2d4', trim: '#f2c14e' },
  { id: 'sable', name: 'Sable', cls: 'Dusk Rogue', hp: 27, atk: 14, def: 3, move: 6, range: [1, 1], spd: 13,
    ability: 'Vanish', abilityNote: 'Untargetable next enemy phase; next hit +6.', color: '#37414f', trim: '#9fd8e8' },
  { id: 'pavel', name: 'Pavel', cls: 'Lance Rider', hp: 33, atk: 14, def: 5, move: 7, range: [1, 1], spd: 10,
    ability: 'Full Charge', abilityNote: 'After moving 4+ tiles, +7 damage and shove.', color: '#b5542d', trim: '#ffe3b3' },
];

// The Ashen Host: brutes soak hits, hounds flank, warlocks punish clusters.
export const FOES = {
  brute:   { cls: 'Ash Brute', hp: 30, atk: 10, def: 4, move: 3, range: [1, 1], spd: 4, color: '#7a3b3b', trim: '#d8d3c3' },
  spear:   { cls: 'Cinder Spearman', hp: 22, atk: 9, def: 3, move: 4, range: [1, 1], spd: 6, color: '#8c4a2f', trim: '#e8c39a' },
  crossbow:{ cls: 'Bolt Skirmisher', hp: 17, atk: 9, def: 2, move: 4, range: [2, 3], spd: 9, color: '#6e5540', trim: '#f0d9a8' },
  warlock: { cls: 'Hex Warlock', hp: 16, atk: 11, def: 2, move: 4, range: [1, 2], spd: 7, color: '#4b2a63', trim: '#c99aff' },
  hound:   { cls: 'Ember Hound', hp: 15, atk: 9, def: 2, move: 7, range: [1, 1], spd: 12, color: '#93502a', trim: '#ffb36a' },
  captain: { cls: 'Ashen Captain', hp: 42, atk: 12, def: 6, move: 4, range: [1, 2], spd: 8, color: '#33272e', trim: '#ff7a5c' },
};

const FOE_NAMES = ['Ghor', 'Vex', 'Marn', 'Skit', 'Odo', 'Rask', 'Ilsa', 'Bramm', 'Kett', 'Yara', 'Fenwick', 'Sorn'];

// Three hand-built maps. Rows are terrain glyphs; foes are [kind, x, y].
export const MAPS = [
  {
    title: 'I. The Ford at Larkmere',
    objective: 'Defeat every Ashen raider. Rowan must survive.',
    intro: 'Raiders hold the far bank. Cross the bridge — or wade the shallows of pine and hill.',
    rows: [
      '....ff....f.',
      '.ff...hh....',
      '....ww...ff.',
      '..f.ww.h....',
      '.rrrbbrrr.g.',
      '....ww...f..',
      '.h..ww..ff..',
      '....ww....t.',
      '.ff....hh...',
    ],
    heroes: [[1, 3], [0, 5], [1, 6], [0, 4], [2, 7], [1, 2]],
    foes: [['spear', 8, 4], ['crossbow', 10, 2], ['hound', 9, 6], ['brute', 10, 4],
           ['spear', 7, 3], ['warlock', 11, 5], ['hound', 8, 7]],
  },
  {
    title: 'II. Pinewood Ambush',
    objective: 'Break the ambush. Rowan must survive.',
    intro: 'The pines are full of crossbows. Use the trees as shields and hunt the warlock first.',
    rows: [
      '.ff..ff..ff.',
      'fff.f..f.fff',
      '.f..hh..f...',
      '..f....f..t.',
      '.rr.ff.rr...',
      '...f..f..ff.',
      '.ff..gg..f..',
      '..f..ff....f',
      '.h..f..ff.h.',
    ],
    heroes: [[5, 8], [4, 7], [6, 8], [5, 7], [7, 8], [6, 7]],
    foes: [['crossbow', 2, 1], ['crossbow', 9, 1], ['warlock', 5, 2], ['hound', 1, 4],
           ['hound', 10, 4], ['brute', 6, 3], ['spear', 4, 3], ['spear', 8, 5]],
  },
  {
    title: 'III. The Ashen Gate',
    objective: 'Slay the Ashen Captain and clear the gate. Rowan must survive.',
    intro: 'The Captain waits on ash and stone. Everything you have learned, all at once.',
    rows: [
      'aa..t..t..aa',
      'a....aa....a',
      '..ff.aa.ff..',
      '....aaaa....',
      '.h..agga..h.',
      '....aaaa....',
      '..ff....ff..',
      '.rr..hh..rr.',
      '....rrrr....',
    ],
    heroes: [[4, 8], [3, 7], [7, 8], [5, 8], [8, 7], [6, 8]],
    foes: [['captain', 5, 1], ['warlock', 3, 1], ['warlock', 8, 1], ['brute', 4, 3],
           ['brute', 7, 3], ['crossbow', 1, 2], ['crossbow', 10, 2], ['hound', 2, 5], ['hound', 9, 5]],
  },
];

export function foeName(i) { return FOE_NAMES[i % FOE_NAMES.length]; }
