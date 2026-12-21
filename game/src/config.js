/**
 * Static configuration, palette, layout bounds, and puzzle definitions
 * for "The Lamplighter's Last Shift".
 */

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 720;

export const HUD_HEIGHT = 48;
export const INVENTORY_Y = 626;
export const INVENTORY_HEIGHT = 94;

export const PALETTE = {
  bgDeep: '#071217',
  wallDark: '#0d1f27',
  wallMid: '#132c36',
  wallLight: '#1c3e4a',
  timberDark: '#1b1410',
  timberMid: '#2d2018',
  timberLight: '#453124',
  floorDark: '#140f0c',
  floorLight: '#281d16',
  brassDark: '#6b4e1f',
  brassMid: '#b08334',
  brassBright: '#e0b458',
  amberGlow: '#f2a649',
  amberBright: '#ffd584',
  seaTeal: '#2c5c69',
  moonMist: '#7ab4bc',
  crimson: '#c94338',
  crimsonBright: '#ef6b5e',
  emerald: '#4ea878',
  emeraldBright: '#78d4a0',
  parchment: '#e7d7b4',
  parchmentInk: '#2c1f14',
  chalkSlate: '#182428',
  chalkWhite: '#dce8e6',
  chalkAmber: '#f3be65',
  panelBg: 'rgba(9, 21, 27, 0.94)',
  panelBorder: '#9c742e',
  textLight: '#ebe2cf',
  textMuted: '#93aba8',
};

/**
 * Correct puzzle combinations.
 * Clock hands: Short (hour)=4, Long (minute)=9, Crimson (second)=2.
 * Painting plaque: "Crimson Needle first, Long Hand second, Short Hand last." => [2, 9, 4].
 */
export const DIAL_SOLUTION = [2, 9, 4];

/**
 * Tide Board rows:
 * Only LIT watches, bottom to top, Feet column => 1, 5, 8, 3 => "1583".
 */
export const TIDE_ROWS = [
  { time: '22:00', phase: 'NEAP', feet: 3, lit: true },
  { time: '00:00', phase: 'EBB', feet: 7, lit: false },
  { time: '02:00', phase: 'SURGE', feet: 8, lit: true },
  { time: '04:00', phase: 'CREST', feet: 5, lit: true },
  { time: '06:00', phase: 'SLACK', feet: 1, lit: true },
];

export const KEYPAD_SOLUTION = '1583';

export const CLOCK_HANDS = {
  shortHour: 4,
  longMinute: 9,
  crimsonSecond: 2,
};

export const STALL_HINT_SECONDS = 25;
export const STALL_HINT_MOVES = 6;

export const ITEMS = {
  key: {
    id: 'key',
    name: 'Brass Key',
    shortDesc: 'Heavy warded lighthouse key',
  },
  note: {
    id: 'note',
    name: "Lamplighter's Note",
    shortDesc: 'Torn shift log with keypad rule',
  },
};

/** Interactive room hotspots in logical 1280x720 coordinates. */
export const HOTSPOTS = [
  {
    id: 'porthole',
    label: 'Storm Porthole',
    x: 92,
    y: 120,
    w: 164,
    h: 164,
  },
  {
    id: 'clock',
    label: 'Bulkhead Clock',
    x: 312,
    y: 112,
    w: 146,
    h: 146,
  },
  {
    id: 'painting',
    label: '"Three Beacons" Painting',
    x: 492,
    y: 108,
    w: 214,
    h: 158,
  },
  {
    id: 'tideboard',
    label: 'Harbour Tide Board',
    x: 742,
    y: 114,
    w: 222,
    h: 228,
  },
  {
    id: 'drawer',
    label: "Keeper's Desk Drawer",
    x: 332,
    y: 412,
    w: 264,
    h: 148,
  },
  {
    id: 'dial',
    label: 'Door Brass Dial (Lock 1)',
    x: 1030,
    y: 186,
    w: 124,
    h: 124,
  },
  {
    id: 'keypad',
    label: 'Door Brass Keypad (Lock 2)',
    x: 1044,
    y: 334,
    w: 98,
    h: 126,
  },
  {
    id: 'keyhole',
    label: 'Door Mortise Keyhole (Lock 3)',
    x: 1054,
    y: 482,
    w: 78,
    h: 74,
  },
];
