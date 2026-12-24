// The Lantern Atlas — world data: one big island, seven named landmarks,
// a lantern road joining them, and a courier's round of seven errands.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3800;
export const WORLD_H = 2700;

export const PLAYER = {
  startX: 800, startY: 2010,
  walkSpeed: 235, runSpeed: 345, bikeSpeed: 545,
  radius: 17,
};

export const LANDMARKS = [
  { id: 'village', name: 'Bramblewick Village', short: 'Bramblewick', x: 850, y: 1850, icon: 'house' },
  { id: 'windmill', name: 'Tomas\u2019 Windmill', short: 'Windmill', x: 1680, y: 1420, icon: 'mill' },
  { id: 'waterfall', name: 'Mistfall Falls', short: 'Mistfall', x: 940, y: 430, icon: 'falls' },
  { id: 'pinewood', name: 'Pinewood Camp', short: 'Pinewood', x: 2140, y: 760, icon: 'pine' },
  { id: 'observatory', name: 'Old Observatory', short: 'Observatory', x: 2920, y: 540, icon: 'dome' },
  { id: 'harbour', name: 'Cider Harbour', short: 'Harbour', x: 3080, y: 1520, icon: 'anchor' },
  { id: 'lighthouse', name: 'Lantern Point Light', short: 'Lighthouse', x: 3260, y: 2180, icon: 'light' },
  { id: 'orchard', name: 'Ember Orchard', short: 'Orchard', x: 1500, y: 2220, icon: 'apple' },
];

// Dirt roads between landmarks. Each road is a polyline the renderer
// paints into the ground and the map screen redraws as the route network.
export const ROADS = [
  [[850, 1900], [1120, 1840], [1360, 1680], [1560, 1520], [1680, 1460]],
  [[1680, 1460], [1980, 1420], [2320, 1400], [2680, 1440], [3020, 1500]],
  [[3080, 1560], [3180, 1820], [3240, 2050], [3260, 2140]],
  [[850, 1960], [1120, 2120], [1500, 2220], [1960, 2300], [2480, 2280], [2960, 2220], [3240, 2160]],
  [[1680, 1400], [1880, 1120], [2040, 900], [2140, 800]],
  [[2140, 760], [2440, 660], [2720, 580], [2900, 560]],
  [[850, 1800], [780, 1420], [820, 1040], [900, 680], [940, 520]],
  [[940, 560], [1280, 548], [1720, 648], [2140, 760]],
  [[1680, 1480], [1620, 1820], [1540, 2140], [1500, 2200]],
  [[2920, 580], [3020, 980], [3060, 1400], [3080, 1480]],
];

// The courier's round. `route` is the dashed line drawn on the map from
// where the errand begins to where it ends, following the roads.
export const QUESTS = [
  {
    title: 'The Lantern Round',
    task: 'Meet Elder Mara by the village well',
    x: 850, y: 1815, who: 'Elder Mara', carry: '',
    route: [[800, 2010], [830, 1910], [850, 1830]],
    lines: ['Wren! Tonight every lantern on the island must burn for the festival.',
      'Take this seed satchel to Tomas at the windmill — and mind the hill road.'],
  },
  {
    title: 'Seeds for the Windmill',
    task: 'Carry the seed satchel to Tomas\u2019 Windmill',
    x: 1680, y: 1495, who: 'Tomas the miller', carry: 'Seed satchel',
    route: [[850, 1900], [1120, 1840], [1360, 1680], [1560, 1520], [1680, 1495]],
    lines: ['Fresh seed, right on time. The sails will turn all festival week.',
      'Pip at Pinewood Camp is charting the stars — take her this brass compass.'],
  },
  {
    title: 'A Compass for Pinewood',
    task: 'Take the brass compass to Pip at Pinewood Camp',
    x: 2140, y: 805, who: 'Pip the cartographer', carry: 'Brass compass',
    route: [[1680, 1460], [1880, 1120], [2040, 900], [2140, 805]],
    lines: ['North is exactly where I left it. Splendid.',
      'My star chart is finished — carry it up to the Old Observatory.'],
  },
  {
    title: 'The Star Chart',
    task: 'Deliver the star chart to the Old Observatory',
    x: 2920, y: 615, who: 'Professor Fen', carry: 'Star chart',
    route: [[2140, 760], [2440, 660], [2720, 580], [2920, 615]],
    lines: ['Tonight the Lantern Comet crosses the dome. Perfect timing.',
      'Captain Rue at Cider Harbour needs this tide table before she sails.'],
  },
  {
    title: 'Tides for the Captain',
    task: 'Bring the tide table to Captain Rue at Cider Harbour',
    x: 3080, y: 1520, who: 'Captain Rue', carry: 'Tide table',
    route: [[2920, 580], [3020, 980], [3060, 1400], [3080, 1520]],
    lines: ['High water at dusk — we sail with the festival fleet.',
      'Last leg, courier: lamp oil for Keeper Bram at Lantern Point.'],
  },
  {
    title: 'Oil for Lantern Point',
    task: 'Carry lamp oil to Keeper Bram and light the great lamp',
    x: 3260, y: 2145, who: 'Keeper Bram', carry: 'Lamp oil',
    route: [[3080, 1560], [3180, 1820], [3240, 2050], [3260, 2145]],
    lines: ['There she goes — one bright road home across the water.',
      'Ride back to Bramblewick, Wren. The whole village is waiting for you.'],
  },
  {
    title: 'Home for the Festival',
    task: 'Return to Elder Mara in Bramblewick Village',
    x: 850, y: 1815, who: 'Elder Mara', carry: 'Festival ribbon',
    route: [[3260, 2160], [2960, 2220], [2480, 2280], [1960, 2300], [1500, 2220], [1120, 2120], [850, 1900], [850, 1830]],
    lines: ['Windmill, pinewood, observatory, harbour, lighthouse — every lantern lit!',
      'The Lantern Atlas is complete. Happy festival, Wren.'],
  },
];

export const NPC_LINES = [
  'Fine morning for the hill road!',
  'Glowberries grow thickest near Mistfall.',
  'Press M and the whole island unfolds.',
  'The orchard path is quicker than it looks.',
  'I saw the comet chart — marvellous thing.',
  'Mind the sheep. They mind nobody.',
];

export const COLOURS = {
  ink: '#22303a', parchment: '#f6e7c8', parchmentDark: '#e8d3a8',
  gold: '#ffb84d', goldBright: '#ffd98a', teal: '#1f6f6b', red: '#c94f42',
  cream: '#fff6e3',
};
