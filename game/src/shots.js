// Deterministic poses for the four screenshots, reached with ?shot=name.
// Each pose sets the errand, the hour, the explored country and Wren's
// place on the island so every render shows the same scene.
import { reveal, snapCamera, burst } from './game.js';

function exploreBand(state, points, radius = 340) {
  for (const [x, y] of points) reveal(state, x, y, radius);
}

export function applyShot(state, name) {
  const p = state.player;
  state.phase = 'play';
  state.time = 12.4;
  state.dialogue = null;
  state.dialogueTimer = 0;
  state.toastTimer = 0;

  if (name === 'cover') {
    // On the hill road between Bramblewick and the windmill, seed satchel
    // in hand: village behind, windmill ahead, route underfoot.
    state.questIndex = 1;
    state.dayT = 0.24;
    state.elapsed = 96;
    p.x = 1300; p.y = 1690; p.dir = 1; p.moving = true; p.walkPhase = 2.2;
    p.onBike = false;
    state.bike.x = 1205; state.bike.y = 1762; state.bike.angle = -0.42;
    state.cam.x = 760; state.cam.y = 1280;
    state.stamps = new Set(['village', 'orchard']);
    state.world.berries.slice(0, 3).forEach((b) => { b.taken = true; });
    exploreBand(state, [[850, 1850], [1120, 1840], [1360, 1680], [1500, 2220], [850, 1400]]);
    state.toast = '✦ Errand complete — next: Seeds for the Windmill';
    state.toastTimer = 3;
  } else if (name === 'map') {
    // The parchment atlas open at the windmill, dashed route to Pinewood.
    state.questIndex = 2;
    state.dayT = 0.34;
    state.elapsed = 284;
    p.x = 1835; p.y = 1510; p.dir = 1; p.moving = false;
    p.onBike = false;
    state.bike.x = 1595; state.bike.y = 1585; state.bike.angle = 0.3;
    state.stamps = new Set(['village', 'windmill', 'orchard', 'waterfall']);
    state.world.berries.slice(0, 7).forEach((b) => { b.taken = true; });
    exploreBand(state, [
      [850, 1850], [1120, 1840], [1360, 1680], [1680, 1460], [1880, 1120],
      [850, 1400], [820, 1040], [940, 560], [1300, 620], [1500, 2220],
      [1120, 2120], [1960, 2300], [2140, 800],
    ], 380);
    state.phase = 'map';
  } else if (name === 'bike') {
    // Riding the harbour road into Cider Harbour, lamp oil in the
    // basket, golden hour over the bay and the moored boats.
    state.questIndex = 5;
    state.dayT = 0.80;
    state.elapsed = 612;
    p.x = 2958; p.y = 1472; p.dir = 1; p.moving = true; p.walkPhase = 4.1;
    p.onBike = true; p.speed = 545;
    state.bike.x = p.x; state.bike.y = p.y; state.bike.angle = 0.06;
    state.cam.x = 2180; state.cam.y = 1060;
    state.bike.wheelSpin = 8.4;
    state.stamps = new Set(['village', 'windmill', 'waterfall', 'pinewood', 'observatory', 'harbour', 'orchard']);
    state.world.berries.slice(0, 15).forEach((b) => { b.taken = true; });
    exploreBand(state, [
      [850, 1850], [1680, 1460], [2140, 800], [2920, 560], [3080, 1520],
      [3180, 1820], [1500, 2220], [2480, 2280],
    ], 420);
    for (let i = 0; i < 14; i++) {
      state.particles.push({
        x: p.x - 44 - i * 15, y: p.y + 8 + (i % 3) * 7 - i * 1.5,
        vx: -30, vy: -12, life: 0.8, maxLife: 0.8,
        size: 5 + (i % 4) * 2.2, colour: '#e6cd9c', shape: 'circle',
        gravity: -20, alpha: 0.5,
      });
    }
    state.toast = '🫐 Glowberry gathered — 15 of 24';
    state.toastTimer = 3;
  } else if (name === 'festival') {
    // Home again: dusk on the village green, bunting up, neighbours
    // gathered, every lantern burning.
    state.questIndex = 7;
    state.festival = true;
    state.showFestivalPanel = true;
    state.dayT = 0.93;
    state.elapsed = 754;
    p.x = 850; p.y = 1962; p.dir = 1; p.moving = false;
    state.cam.x = 210; state.cam.y = 1520;
    p.onBike = false;
    state.bike.x = 760; state.bike.y = 2010; state.bike.angle = 0.5;
    state.stamps = new Set(['village', 'windmill', 'waterfall', 'pinewood', 'observatory', 'harbour', 'lighthouse', 'orchard']);
    state.world.berries.slice(0, 19).forEach((b) => { b.taken = true; });
    exploreBand(state, [
      [850, 1850], [1680, 1460], [2140, 800], [2920, 560], [3080, 1520],
      [3260, 2180], [1500, 2220], [940, 560],
    ], 460);
    const gather = [
      [742, 1908], [958, 1902], [688, 1988], [1018, 1982], [790, 2052],
      [922, 2058], [640, 1900], [1070, 1896], [850, 2088], [720, 1820],
      [985, 1812], [850, 1752],
    ];
    state.npcs.forEach((n, i) => {
      n.x = gather[i][0]; n.y = gather[i][1];
      n.dir = n.x < 850 ? 1 : -1; n.moving = false;
    });
    for (let i = 0; i < 4; i++) {
      burst(state, 620 + i * 160, 1720 + (i % 2) * 70,
        ['#ff8fab', '#ffd166', '#7fd0d8', '#c39bd3', '#ff9e6d'], 30, 260, 'rect');
    }
    state.dialogue = {
      who: 'Elder Mara',
      lines: ['Windmill, pinewood, observatory, harbour, lighthouse — every lantern lit!',
        'The Lantern Atlas is complete. Happy festival, Wren.'],
    };
    state.dialogueTimer = 9;
  } else {
    return false;
  }
  // Cover, bicycle and festival poses frame the scene by hand above;
  // the map pose simply centres on Wren.
  if (name === 'map') snapCamera(state);
  return true;
}
