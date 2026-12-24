// Game state and rules: movement, collisions, the errand chain, the
// bicycle, villagers, sheep, collectibles, stamps and the day cycle.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PLAYER, LANDMARKS, QUESTS, NPC_LINES } from './config.js';
import { buildWorld, isWater } from './world.js';
import { clamp, dist, TAU, angleTurn } from './random.js';

const NPC_DEFS = [
  { name: 'Elder Mara', x: 850, y: 1815, coat: '#7a5a8c', hair: '#e8e2d4', skin: '#e8b48c', bun: true, hat: null, home: [850, 1830], roam: 26 },
  { name: 'Tomas the miller', x: 1680, y: 1495, coat: '#b5763a', hair: '#6d4a2f', skin: '#f2c49b', beard: true, home: [1680, 1500], roam: 30 },
  { name: 'Pip the cartographer', x: 2140, y: 805, coat: '#3e7d74', hair: '#33424e', skin: '#c98a5e', hat: '#ffd166', home: [2140, 815], roam: 44 },
  { name: 'Professor Fen', x: 2920, y: 615, coat: '#38618c', hair: '#d8d2c4', skin: '#f2c49b', beard: true, hat: '#33424e', home: [2920, 625], roam: 30 },
  { name: 'Captain Rue', x: 3080, y: 1520, coat: '#a03d4e', hair: '#22303a', skin: '#8a5a3c', hat: '#22303a', home: [3070, 1530], roam: 40 },
  { name: 'Keeper Bram', x: 3260, y: 2145, coat: '#c9a227', hair: '#e8e2d4', skin: '#e8b48c', beard: true, home: [3250, 2155], roam: 26 },
  { name: 'Juniper', x: 760, y: 1905, coat: '#c94f42', hair: '#5d3a26', skin: '#f2c49b', bun: true, home: [760, 1905], roam: 95 },
  { name: 'Old Tam', x: 980, y: 1875, coat: '#5d7d4a', hair: '#d8d2c4', skin: '#e8b48c', beard: true, hat: '#8a6238', home: [980, 1875], roam: 80 },
  { name: 'Sella', x: 1500, y: 2160, coat: '#e08a3c', hair: '#33424e', skin: '#c98a5e', bun: true, home: [1500, 2170], roam: 90 },
  { name: 'Finn', x: 3000, y: 1440, coat: '#38618c', hair: '#b5763a', skin: '#f2c49b', hat: '#c94f42', home: [3000, 1450], roam: 85 },
  { name: 'Willa', x: 1010, y: 600, coat: '#7a5a8c', hair: '#22303a', skin: '#8a5a3c', bun: true, home: [1010, 610], roam: 70 },
  { name: 'Bramley', x: 1760, y: 1560, coat: '#3e7d74', hair: '#6d4a2f', skin: '#f2c49b', hat: '#ffd166', home: [1760, 1565], roam: 75 },
];

const SHEEP_SPOTS = [
  [1250, 1980], [1330, 2050], [1180, 2080], [2050, 1720], [2160, 1800],
  [2380, 1050], [2480, 1120], [620, 1280], [700, 1360], [2680, 1980],
];

export function createState(seed = 7) {
  const world = buildWorld(seed);
  const state = {
    phase: 'title',
    world,
    time: 0,
    dayT: 0.20,
    elapsed: 0,
    questIndex: 0,
    festival: false,
    showFestivalPanel: false,
    stamps: new Set(),
    explored: new Set(),
    dialogue: null,
    dialogueTimer: 0,
    toast: '',
    toastTimer: 0,
    hint: '',
    particles: [],
    buttons: [],
    mouse: { x: 0, y: 0 },
    chatIndex: 0,
    stepTimer: 0,
    smokeTimer: 0,
    player: {
      x: PLAYER.startX, y: PLAYER.startY, dir: 1, moving: false,
      walkPhase: 0, onBike: false, speed: 0, angle: -0.6,
      coat: '#1f6f6b', trousers: '#3c5a66', skin: '#f2c49b',
      hair: '#5d3a26', bun: true, scarf: '#c94f42', satchel: true, seed: 3,
    },
    bike: { x: 905, y: 1975, angle: -0.5, wheelSpin: 0 },
    npcs: NPC_DEFS.map((d, i) => ({
      ...d, dir: i % 2 ? -1 : 1, moving: false, walkPhase: i * 1.7,
      seed: i * 2.3, tx: d.x, ty: d.y, wait: 1 + i * 0.7, trousers: '#4a5a6a',
    })),
    sheep: SHEEP_SPOTS.map(([x, y], i) => ({
      x, y, dir: i % 2 ? -1 : 1, moving: false, seed: i * 1.9,
      tx: x, ty: y, wait: i * 0.8, home: [x, y], walkPhase: i,
    })),
    clouds: Array.from({ length: 14 }, (_, i) => ({
      x: (i * 613) % WORLD_W, y: (i * 389) % WORLD_H,
      speed: 9 + (i % 5) * 3,
      puffs: [[0, 0, 120], [-95, 14, 82], [100, 10, 90], [-40, -26, 76], [48, -22, 70]],
    })),
    butterflies: Array.from({ length: 16 }, (_, i) => ({
      x: 700 + i * 170, y: 1700 + ((i * 331) % 700),
      seed: i * 2.7, colour: ['#ff8fab', '#ffd166', '#c39bd3', '#7fd0d8'][i % 4],
    })),
    cam: { x: 0, y: 0 },
  };
  snapCamera(state);
  reveal(state, state.player.x, state.player.y, 300);
  return state;
}

export function snapCamera(state) {
  state.cam.x = clamp(state.player.x - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  state.cam.y = clamp(state.player.y - VIEW_H / 2, 0, WORLD_H - VIEW_H);
}

export function reveal(state, x, y, radius) {
  const cell = 100;
  const cx = Math.floor(x / cell), cy = Math.floor(y / cell);
  const r = Math.ceil(radius / cell);
  for (let i = -r; i <= r; i++) {
    for (let j = -r; j <= r; j++) {
      if (Math.hypot(i, j) * cell <= radius + cell * 0.6) {
        state.explored.add(`${cx + i},${cy + j}`);
      }
    }
  }
}

function blocked(state, x, y) {
  if (x < 40 || y < 40 || x > WORLD_W - 40 || y > WORLD_H - 40) return true;
  if (isWater(x, y)) return true;
  for (const c of state.world.colliders) {
    if (dist(x, y, c.x, c.y) < c.r + PLAYER.radius - 6) return true;
  }
  return false;
}

export function burst(state, x, y, colours, count = 26, speed = 190, shape = 'circle') {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * TAU;
    const v = speed * (0.35 + Math.random() * 0.85);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90,
      life: 0.9 + Math.random() * 0.9, maxLife: 1.8,
      size: shape === 'rect' ? 11 : 4.5 + Math.random() * 4,
      colour: colours[i % colours.length], shape,
      rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 9,
      gravity: shape === 'rect' ? 150 : 260, alpha: 0.95,
    });
  }
}

function toast(state, text, seconds = 3.4) {
  state.toast = text;
  state.toastTimer = seconds;
}

export function completeQuest(state, sound) {
  const quest = QUESTS[state.questIndex];
  if (!quest) return;
  state.dialogue = { who: quest.who, lines: quest.lines };
  state.dialogueTimer = 7.5;
  burst(state, quest.x, quest.y - 60, ['#ffd166', '#ff8fab', '#7fd0d8', '#fff6e3'], 34, 220);
  state.questIndex++;
  if (state.questIndex >= QUESTS.length) {
    state.festival = true;
    state.showFestivalPanel = true;
    state.dayT = 0.93;
    sound.fanfare();
    for (let i = 0; i < 5; i++) {
      burst(state, 850 + (i - 2) * 190, 1760 - (i % 2) * 90,
        ['#ff8fab', '#ffd166', '#7fd0d8', '#c39bd3', '#ff9e6d'], 42, 300, 'rect');
    }
    toast(state, '✦ Every lantern on the island is lit! ✦', 5);
  } else {
    sound.questDone();
    toast(state, `✦ Errand complete — next: ${QUESTS[state.questIndex].title}`, 4);
  }
}

export function interact(state, sound) {
  const p = state.player;
  const quest = QUESTS[state.questIndex];
  if (quest && !state.festival && dist(p.x, p.y, quest.x, quest.y) < 105) {
    completeQuest(state, sound);
    return 'quest';
  }
  if (p.onBike) {
    p.onBike = false;
    p.x = state.bike.x + Math.sin(state.bike.angle) * 34;
    p.y = state.bike.y - Math.cos(state.bike.angle) * 34 + 10;
    if (blocked(state, p.x, p.y)) { p.x = state.bike.x; p.y = state.bike.y + 42; }
    sound.bell();
    toast(state, 'Off the bicycle — stretch those legs.', 2.2);
    return 'dismount';
  }
  if (dist(p.x, p.y, state.bike.x, state.bike.y) < 85) {
    p.onBike = true;
    p.x = state.bike.x; p.y = state.bike.y;
    sound.bell();
    toast(state, 'On your bicycle — Shift to pedal hard, E to hop off.', 3);
    return 'mount';
  }
  for (const n of state.npcs) {
    if (dist(p.x, p.y, n.x, n.y) < 85) {
      state.dialogue = { who: n.name, lines: [NPC_LINES[state.chatIndex++ % NPC_LINES.length]] };
      state.dialogueTimer = 4.5;
      sound.talk();
      return 'chat';
    }
  }
  return 'none';
}

function updateHint(state) {
  const p = state.player;
  const quest = QUESTS[state.questIndex];
  if (quest && !state.festival && dist(p.x, p.y, quest.x, quest.y) < 105) {
    state.hint = `E — Talk to ${quest.who}`;
  } else if (p.onBike) {
    state.hint = 'E — Hop off the bicycle';
  } else if (dist(p.x, p.y, state.bike.x, state.bike.y) < 85) {
    state.hint = 'E — Ride the bicycle';
  } else {
    const near = state.npcs.find((n) => dist(p.x, p.y, n.x, n.y) < 85);
    state.hint = near ? `E — Chat with ${near.name}` : '';
  }
}

export function update(state, dt, input, sound) {
  state.time += dt;
  state.mouse = input.mouse;
  if (state.toastTimer > 0) state.toastTimer -= dt;
  if (state.dialogueTimer > 0) state.dialogueTimer -= dt;

  // Ambient life keeps moving behind title and pause panels.
  for (const c of state.clouds) {
    c.x += c.speed * dt;
    if (c.x > WORLD_W + 320) { c.x = -320; c.y = (c.y + 517) % WORLD_H; }
  }
  for (const b of state.butterflies) {
    b.x += Math.sin(state.time * 0.7 + b.seed) * 26 * dt;
    b.y += Math.cos(state.time * 0.9 + b.seed * 1.3) * 20 * dt;
  }
  updateParticles(state, dt);
  updateWanderers(state, dt);

  if (state.phase === 'title') {
    // Slow pan across the village green and up the hill road.
    const t = state.time * 0.05;
    const fx = 980 + Math.sin(t) * 260;
    const fy = 1780 + Math.cos(t * 0.8) * 130;
    state.cam.x = clamp(fx - VIEW_W / 2, 0, WORLD_W - VIEW_W);
    state.cam.y = clamp(fy - VIEW_H / 2, 0, WORLD_H - VIEW_H);
    return;
  }
  if (state.phase !== 'play') return;

  if (!state.festival) {
    state.elapsed += dt;
    state.dayT += dt / 460;
    if (state.dayT > 1) state.dayT = 0.04;
  }

  const p = state.player;
  const axis = input.axis();
  let mx = axis.x, my = axis.y;
  if (!axis.active && input.mouse.down) {
    const wx = state.cam.x + input.mouse.x;
    const wy = state.cam.y + input.mouse.y;
    const d = dist(p.x, p.y, wx, wy);
    if (d > 26) { mx = (wx - p.x) / d; my = (wy - p.y) / d; }
  }
  const moving = mx !== 0 || my !== 0;
  const topSpeed = p.onBike
    ? (input.running ? PLAYER.bikeSpeed * 1.28 : PLAYER.bikeSpeed)
    : (input.running ? PLAYER.runSpeed : PLAYER.walkSpeed);
  p.speed += ((moving ? topSpeed : 0) - p.speed) * Math.min(1, dt * (p.onBike ? 2.6 : 9));
  p.moving = p.speed > 24;
  if (moving) {
    p.angle = Math.atan2(my, mx);
    if (Math.abs(mx) > 0.12) p.dir = mx > 0 ? 1 : -1;
    const stepX = mx * p.speed * dt;
    const stepY = my * p.speed * dt;
    if (!blocked(state, p.x + stepX, p.y)) p.x += stepX;
    if (!blocked(state, p.x, p.y + stepY)) p.y += stepY;
    p.walkPhase += dt * (p.onBike ? 7 : input.running ? 13 : 10);
    state.stepTimer -= dt;
    if (state.stepTimer <= 0) {
      state.stepTimer = p.onBike ? 0.34 : input.running ? 0.27 : 0.36;
      sound.step(p.onBike);
      if (p.onBike && p.speed > 300) {
        state.particles.push({
          x: p.x - mx * 34, y: p.y - my * 34 + 8,
          vx: -mx * 46 + (Math.random() - 0.5) * 30, vy: -my * 30 - 14,
          life: 0.55, maxLife: 0.55, size: 5 + Math.random() * 5,
          colour: '#e6cd9c', shape: 'circle', gravity: -30, alpha: 0.55,
        });
      }
    }
  }
  if (p.onBike) {
    state.bike.x = p.x; state.bike.y = p.y;
    if (moving) {
      state.bike.angle += angleTurn(state.bike.angle, p.angle) * Math.min(1, dt * 7);
    }
    state.bike.wheelSpin += (p.speed * dt) / 17;
  }

  // Camera follows with a gentle look-ahead.
  const lookX = moving ? mx * 70 : 0;
  const lookY = moving ? my * 46 : 0;
  const targetX = clamp(p.x + lookX - VIEW_W / 2, 0, WORLD_W - VIEW_W);
  const targetY = clamp(p.y + lookY - VIEW_H / 2, 0, WORLD_H - VIEW_H);
  const ease = Math.min(1, dt * 4.2);
  state.cam.x += (targetX - state.cam.x) * ease;
  state.cam.y += (targetY - state.cam.y) * ease;

  reveal(state, p.x, p.y, p.onBike ? 330 : 290);
  updateHint(state);

  // Glowberries.
  for (const b of state.world.berries) {
    if (!b.taken && dist(p.x, p.y, b.x, b.y) < 40) {
      b.taken = true;
      sound.pickup();
      burst(state, b.x, b.y - 14, ['#ff8fab', '#ffd166', '#fff6e3'], 16, 150);
      const got = state.world.berries.filter((x) => x.taken).length;
      toast(state, `🫐 Glowberry gathered — ${got} of 24`, 2.6);
    }
  }
  // Atlas stamps for first visits.
  for (const l of LANDMARKS) {
    if (!state.stamps.has(l.id) && dist(p.x, p.y, l.x, l.y) < 205) {
      state.stamps.add(l.id);
      sound.stamp();
      toast(state, `✦ Atlas stamp — ${l.name} (${state.stamps.size} of 8)`, 3.6);
    }
  }

  // Chimney smoke and drifting petals near the camera.
  state.smokeTimer -= dt;
  if (state.smokeTimer <= 0) {
    state.smokeTimer = 0.16;
    for (const h of state.world.houses) {
      if (dist(h.x, h.y, p.x, p.y) < 820 && Math.random() < 0.5) {
        state.particles.push({
          x: h.x + h.w * 0.24 + 7, y: h.y - h.h / 2 - 50,
          vx: 14 + Math.random() * 10, vy: -34 - Math.random() * 14,
          life: 2.4, maxLife: 2.4, size: 7 + Math.random() * 6,
          colour: '#f2efe8', shape: 'circle', gravity: -12, alpha: 0.4,
        });
      }
    }
    if (Math.random() < 0.7) {
      state.particles.push({
        x: state.cam.x + Math.random() * VIEW_W, y: state.cam.y - 12,
        vx: 22 + Math.random() * 26, vy: 30 + Math.random() * 26,
        life: 5, maxLife: 5, size: 3.6 + Math.random() * 2.6,
        colour: ['#ffd7e4', '#fff6e3', '#ffe9b0'][Math.floor(Math.random() * 3)],
        shape: 'rect', rot: Math.random() * TAU, vr: 2.4, gravity: 4, alpha: 0.8,
      });
    }
  }
  if (state.festival && Math.random() < dt * 2.2) {
    burst(state, state.cam.x + 180 + Math.random() * (VIEW_W - 360),
      state.cam.y + 130 + Math.random() * 180,
      ['#ff8fab', '#ffd166', '#7fd0d8', '#c39bd3'], 22, 240, 'rect');
  }
  sound.update(dt, true);
}

function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.life -= dt;
    p.vy += (p.gravity ?? 200) * dt;
    p.vx *= (1 - dt * 0.7);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.vr) p.rot = (p.rot || 0) + p.vr * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
}

function updateWanderers(state, dt) {
  const wander = (w, speed, roam, home) => {
    w.wait -= dt;
    const d = dist(w.x, w.y, w.tx, w.ty);
    if (d < 12) {
      w.moving = false;
      if (w.wait <= 0) {
        w.wait = 1.6 + Math.random() * 3.4;
        w.tx = home[0] + (Math.random() - 0.5) * 2 * roam;
        w.ty = home[1] + (Math.random() - 0.5) * 2 * roam * 0.7;
        if (isWater(w.tx, w.ty)) { w.tx = home[0]; w.ty = home[1]; }
      }
      return;
    }
    w.moving = true;
    const vx = (w.tx - w.x) / d, vy = (w.ty - w.y) / d;
    w.x += vx * speed * dt;
    w.y += vy * speed * dt;
    if (Math.abs(vx) > 0.15) w.dir = vx > 0 ? 1 : -1;
    w.walkPhase = (w.walkPhase || 0) + dt * 8;
  };
  for (const n of state.npcs) {
    // Errand hosts stay near their post so Wren can always find them.
    const quest = QUESTS[state.questIndex];
    const isHost = quest && dist(n.x, n.y, quest.x, quest.y) < 90;
    if (isHost || state.phase === 'title') { n.moving = false; continue; }
    wander(n, 52, n.roam, n.home);
  }
  for (const s of state.sheep) wander(s, 34, 120, s.home);
}
