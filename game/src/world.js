// Island generation: terrain painted once into a big ground canvas,
// plus the scenery lists (trees, houses, colliders, berries, lanterns)
// the renderer draws each frame with proper depth sorting.
import { WORLD_W, WORLD_H, ROADS, LANDMARKS } from './config.js';
import { makeRng, clamp, dist, TAU } from './random.js';

export const LAKE = { x: 1050, y: 830, rx: 335, ry: 195 };
export const POND = { x: 2080, y: 2020, rx: 185, ry: 105 };
const ISLE = { x: 1900, y: 1350, rx: 1880, ry: 1270 };

export function islandRadius(angle) {
  return 1 + 0.035 * Math.sin(angle * 3 + 1.2) + 0.025 * Math.sin(angle * 5 + 4.0)
    + 0.018 * Math.sin(angle * 8 + 0.5);
}

export function isWater(x, y) {
  const dx = (x - ISLE.x) / ISLE.rx, dy = (y - ISLE.y) / ISLE.ry;
  const a = Math.atan2(y - ISLE.y, x - ISLE.x);
  if (dx * dx + dy * dy > islandRadius(a) ** 2) return true;
  const lx = (x - LAKE.x) / LAKE.rx, ly = (y - LAKE.y) / LAKE.ry;
  if (lx * lx + ly * ly < 1) return true;
  const px = (x - POND.x) / POND.rx, py = (y - POND.y) / POND.ry;
  if (px * px + py * py < 1) return true;
  // The falls stream, with a stepping-stone crossing near its foot.
  if (x > 905 && x < 972 && y > 440 && y < 700 && !(y > 612 && y < 652)) return true;
  return false;
}

export function distToRoads(x, y) {
  let best = 1e9;
  for (const road of ROADS) {
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const vx = bx - ax, vy = by - ay;
      const t = clamp(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy), 0, 1);
      best = Math.min(best, dist(x, y, ax + vx * t, ay + vy * t));
    }
  }
  return best;
}

const HOUSES = [
  // Bramblewick Village
  { x: 700, y: 1760, w: 120, h: 92, roof: '#b5503c', wall: '#f3e2c2', rot: -0.04 },
  { x: 1010, y: 1745, w: 112, h: 88, roof: '#7a5a8c', wall: '#f7ecd4', rot: 0.05 },
  { x: 690, y: 1960, w: 104, h: 84, roof: '#3e7d74', wall: '#f1dfbc', rot: 0.03 },
  { x: 1035, y: 1945, w: 126, h: 94, roof: '#c47b3a', wall: '#f8eed6', rot: -0.05 },
  { x: 855, y: 1635, w: 96, h: 78, roof: '#a03d4e', wall: '#f3e2c2', rot: 0.02 },
  // Cider Harbour
  { x: 2940, y: 1330, w: 108, h: 86, roof: '#38618c', wall: '#eef0e2', rot: -0.03 },
  { x: 3200, y: 1360, w: 100, h: 82, roof: '#b5503c', wall: '#f6e8ca', rot: 0.04 },
  { x: 2955, y: 1700, w: 116, h: 88, roof: '#3e7d74', wall: '#f1dfbc', rot: 0.02 },
  // Keeper's cottage and the orchard barn
  { x: 3135, y: 2265, w: 92, h: 74, roof: '#8c4a3a', wall: '#f7ecd4', rot: -0.04 },
  { x: 1360, y: 2320, w: 132, h: 92, roof: '#9c5a34', wall: '#e8cfa4', rot: 0.03 },
];

function islandPath(ctx, scale = 1, ox = 0, oy = 0) {
  ctx.beginPath();
  for (let i = 0; i <= 140; i++) {
    const a = (i / 140) * TAU;
    const r = islandRadius(a);
    const x = ox + (ISLE.x + Math.cos(a) * ISLE.rx * r) * scale;
    const y = oy + (ISLE.y + Math.sin(a) * ISLE.ry * r) * scale;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function blob(ctx, rng, x, y, r, colour, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  const n = 9;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * TAU;
    const rr = r * rng.range(0.72, 1.18);
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.72;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
}

function paintGround(rng) {
  const c = document.createElement('canvas');
  c.width = WORLD_W; c.height = WORLD_H;
  const g = c.getContext('2d');

  // Sea, deepening away from the island, with slow wave flecks.
  const sea = g.createRadialGradient(1900, 1350, 700, 1900, 1350, 2500);
  sea.addColorStop(0, '#3d9db4'); sea.addColorStop(0.55, '#2b7f9e'); sea.addColorStop(1, '#1c5a7d');
  g.fillStyle = sea; g.fillRect(0, 0, WORLD_W, WORLD_H);
  g.strokeStyle = 'rgba(255,255,255,0.20)'; g.lineWidth = 3; g.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    const x = rng.range(0, WORLD_W), y = rng.range(0, WORLD_H);
    if (!isWater(x, y)) continue;
    const w = rng.range(14, 42);
    g.beginPath(); g.moveTo(x - w / 2, y);
    g.quadraticCurveTo(x, y - rng.range(3, 7), x + w / 2, y); g.stroke();
  }

  // Sand rim, then grass.
  islandPath(g); g.fillStyle = '#ecd9a4'; g.fill();
  g.save();
  islandPath(g); g.clip();
  const grass = g.createLinearGradient(0, 0, WORLD_W, WORLD_H);
  grass.addColorStop(0, '#7fb069'); grass.addColorStop(0.45, '#8fbc6a');
  grass.addColorStop(0.75, '#a9c46b'); grass.addColorStop(1, '#c2c173');
  g.fillStyle = grass; g.fillRect(0, 0, WORLD_W, WORLD_H);
  // Shrink the grass inside the sand by repainting a sandy edge band.
  g.restore();
  g.save();
  g.beginPath();
  g.rect(0, 0, WORLD_W, WORLD_H);
  for (let i = 140; i >= 0; i--) {
    const a = (i / 140) * TAU, r = islandRadius(a) * 0.978;
    const x = ISLE.x + Math.cos(a) * ISLE.rx * r, y = ISLE.y + Math.sin(a) * ISLE.ry * r;
    if (i === 140) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath(); g.clip();
  g.fillStyle = '#ecd9a4'; g.fillRect(0, 0, WORLD_W, WORLD_H);
  g.restore();

  // Biome washes: cool pinewood north, warm meadow south, dry east.
  const washes = [
    [2100, 620, 780, '#5d9455', 0.35], [1000, 560, 620, '#6da35e', 0.30],
    [1500, 2250, 760, '#d9b968', 0.28], [3150, 1600, 700, '#cbb26a', 0.26],
    [850, 1850, 560, '#9cc46e', 0.30], [2900, 540, 560, '#8aa86b', 0.30],
  ];
  for (const [x, y, r, col, al] of washes) blob(g, rng, x, y, r, col, al);
  for (let i = 0; i < 260; i++) {
    const x = rng.range(150, WORLD_W - 150), y = rng.range(150, WORLD_H - 150);
    if (isWater(x, y)) continue;
    blob(g, rng, x, y, rng.range(60, 210), rng.pick(['#86b862', '#79a95c', '#a4c46e', '#95bd66']), 0.16);
  }

  // Crop fields near the village and windmill.
  const fields = [
    [520, 1480, 330, 210, '#d9b84f', '#c4a23e'], [1080, 1520, 300, 190, '#b7c25e', '#9cab4a'],
    [1850, 1620, 360, 220, '#d9b84f', '#c4a23e'], [2280, 1180, 320, 200, '#c9a86a', '#b08d4e'],
    [1180, 2380, 300, 170, '#b7c25e', '#9cab4a'],
  ];
  for (const [x, y, w, h, base, stripe] of fields) {
    g.save();
    g.beginPath(); g.roundRect(x, y, w, h, 26); g.clip();
    g.fillStyle = base; g.fillRect(x, y, w, h);
    g.fillStyle = stripe;
    for (let sx = x + 8; sx < x + w; sx += 30) g.fillRect(sx, y, 13, h);
    g.restore();
    g.strokeStyle = 'rgba(120,90,40,0.45)'; g.lineWidth = 4;
    g.beginPath(); g.roundRect(x, y, w, h, 26); g.stroke();
  }

  // Lake, pond and the falls stream.
  for (const w of [LAKE, POND]) {
    g.fillStyle = '#e9d49c';
    g.beginPath(); g.ellipse(w.x, w.y, w.rx + 22, w.ry + 18, 0, 0, TAU); g.fill();
    const grad = g.createRadialGradient(w.x, w.y - 40, 60, w.x, w.y, w.rx);
    grad.addColorStop(0, '#7fd0d8'); grad.addColorStop(1, '#3f9db8');
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const x = w.x + rng.range(-w.rx * 0.8, w.rx * 0.8);
      const y = w.y + rng.range(-w.ry * 0.7, w.ry * 0.7);
      g.beginPath(); g.moveTo(x - 18, y); g.quadraticCurveTo(x, y - 5, x + 18, y); g.stroke();
    }
  }
  g.strokeStyle = '#63b8c9'; g.lineWidth = 62; g.lineCap = 'round';
  g.beginPath(); g.moveTo(938, 452); g.quadraticCurveTo(925, 560, 940, 700); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 8;
  g.beginPath(); g.moveTo(930, 470); g.quadraticCurveTo(920, 570, 934, 690); g.stroke();
  // Stepping stones across the stream.
  g.fillStyle = '#9aa3a0';
  for (const sx of [912, 938, 964]) {
    g.beginPath(); g.ellipse(sx, 632, 17, 12, 0.3, 0, TAU); g.fill();
  }

  // Roads: pale dirt with a darker worn centre and stone speckles.
  for (const [width, colour] of [[64, '#d8bd8a'], [50, '#e6cd9c'], [30, '#ecd6a8']]) {
    g.strokeStyle = colour; g.lineWidth = width; g.lineJoin = 'round'; g.lineCap = 'round';
    for (const road of ROADS) {
      g.beginPath();
      road.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
      g.stroke();
    }
  }
  g.fillStyle = 'rgba(150,120,75,0.5)';
  for (let i = 0; i < 1400; i++) {
    const road = rng.pick(ROADS);
    const seg = rng.int(0, road.length - 2);
    const t = rng.next();
    const x = road[seg][0] + (road[seg + 1][0] - road[seg][0]) * t + rng.range(-22, 22);
    const y = road[seg][1] + (road[seg + 1][1] - road[seg][1]) * t + rng.range(-22, 22);
    g.beginPath(); g.ellipse(x, y, rng.range(2, 6), rng.range(1.5, 4), rng.range(0, 3), 0, TAU); g.fill();
  }
  // Village green and harbour quay.
  blob(g, rng, 850, 1850, 215, '#a8cc72', 0.55);
  g.fillStyle = '#cbb590';
  g.beginPath(); g.roundRect(2980, 1430, 300, 190, 30); g.fill();
  g.strokeStyle = 'rgba(130,105,65,0.5)'; g.lineWidth = 3;
  for (let x = 3010; x < 3270; x += 42) { g.beginPath(); g.moveTo(x, 1440); g.lineTo(x, 1610); g.stroke(); }

  // Grass tufts and wildflowers everywhere the roads are not.
  for (let i = 0; i < 5200; i++) {
    const x = rng.range(80, WORLD_W - 80), y = rng.range(80, WORLD_H - 80);
    if (isWater(x, y) || distToRoads(x, y) < 38) continue;
    g.strokeStyle = rng.pick(['rgba(70,130,60,0.55)', 'rgba(90,150,70,0.5)', 'rgba(120,170,80,0.5)']);
    g.lineWidth = 2.4;
    for (let b = -1; b <= 1; b++) {
      g.beginPath(); g.moveTo(x + b * 4, y);
      g.quadraticCurveTo(x + b * 7, y - 9, x + b * 10, y - rng.range(11, 17)); g.stroke();
    }
  }
  const petal = ['#ff8fab', '#ffd166', '#ffffff', '#c39bd3', '#ff9e6d'];
  for (let i = 0; i < 1100; i++) {
    const x = rng.range(80, WORLD_W - 80), y = rng.range(80, WORLD_H - 80);
    if (isWater(x, y) || distToRoads(x, y) < 40) continue;
    g.fillStyle = rng.pick(petal);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * TAU;
      g.beginPath(); g.arc(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.4, 0, TAU); g.fill();
    }
    g.fillStyle = '#f4b942';
    g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill();
  }
  return c;
}

export function buildWorld(seed = 7) {
  const rng = makeRng(1000 + seed * 131);
  const ground = paintGround(rng);

  const trees = [];
  let guard = 0;
  while (trees.length < 610 && guard++ < 11000) {
    const x = rng.range(120, WORLD_W - 120), y = rng.range(120, WORLD_H - 120);
    if (isWater(x, y) || distToRoads(x, y) < 78) continue;
    if (LANDMARKS.some((l) => dist(x, y, l.x, l.y) < 175)) continue;
    if (HOUSES.some((h) => dist(x, y, h.x, h.y) < 105)) continue;
    if (trees.some((t) => dist(x, y, t.x, t.y) < 52)) continue;
    const north = y < 1050;
    const kind = north && rng.chance(0.72) ? 'pine'
      : rng.chance(0.16) ? 'autumn' : rng.chance(0.14) ? 'blossom' : 'oak';
    trees.push({ x, y, kind, s: rng.range(0.8, 1.35), seed: rng.range(0, TAU) });
  }
  // Orchard rows of apple trees.
  for (let r = 0; r < 3; r++) {
    for (let i = 0; i < 6; i++) {
      trees.push({ x: 1330 + i * 74, y: 2085 + r * 78, kind: 'apple', s: 0.92, seed: rng.range(0, TAU) });
    }
  }

  const rocks = [];
  for (let i = 0; i < 130; i++) {
    const x = rng.range(100, WORLD_W - 100), y = rng.range(100, WORLD_H - 100);
    if (isWater(x, y) || distToRoads(x, y) < 55) continue;
    rocks.push({ x, y, s: rng.range(0.6, 1.7), seed: rng.range(0, TAU) });
  }

  // Lantern posts along every road, alternating sides.
  const lanterns = [];
  for (const road of ROADS) {
    let travelled = 0, side = 1;
    for (let i = 0; i < road.length - 1; i++) {
      const [ax, ay] = road[i], [bx, by] = road[i + 1];
      const len = dist(ax, ay, bx, by);
      for (let d = 130; d < len; d += 270) {
        const t = d / len;
        const nx = -(by - ay) / len, ny = (bx - ax) / len;
        lanterns.push({
          x: ax + (bx - ax) * t + nx * 46 * side,
          y: ay + (by - ay) * t + ny * 46 * side,
        });
        side = -side;
      }
      travelled += len;
    }
    void travelled;
  }

  // Glowberries: bright collectibles tucked just off the roads.
  const berries = [];
  guard = 0;
  while (berries.length < 24 && guard++ < 4000) {
    const road = rng.pick(ROADS);
    const seg = rng.int(0, road.length - 2), t = rng.next();
    const x = road[seg][0] + (road[seg + 1][0] - road[seg][0]) * t + rng.range(-120, 120);
    const y = road[seg][1] + (road[seg + 1][1] - road[seg][1]) * t + rng.range(-120, 120);
    if (isWater(x, y) || distToRoads(x, y) < 46) continue;
    if (berries.some((b) => dist(x, y, b.x, b.y) < 260)) continue;
    berries.push({ x, y, taken: false, seed: rng.range(0, TAU) });
  }

  const colliders = [];
  for (const h of HOUSES) colliders.push({ x: h.x, y: h.y + 8, r: Math.max(h.w, h.h) * 0.42 });
  for (const t of trees) colliders.push({ x: t.x, y: t.y + 4, r: 15 * t.s });
  colliders.push(
    { x: 850, y: 1850, r: 34 },            // village well
    { x: 1680, y: 1420, r: 62 },           // windmill
    { x: 3260, y: 2180, r: 48 },           // lighthouse
    { x: 2920, y: 540, r: 74 },            // observatory
    { x: 2140, y: 745, r: 40 },            // camp fire ring
  );

  return { ground, trees, rocks, houses: HOUSES, lanterns, berries, colliders };
}
