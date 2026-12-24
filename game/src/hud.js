// Heads-up display: quest card, minimap, compass, dialogue, the full
// parchment map, and the title / pause / festival panels.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, LANDMARKS, ROADS, QUESTS, COLOURS } from './config.js';
import { islandRadius, LAKE, POND } from './world.js';
import { clamp, TAU } from './random.js';

function panel(g, x, y, w, h, fill = 'rgba(34,48,58,0.82)', stroke = 'rgba(255,217,138,0.55)') {
  g.fillStyle = fill;
  g.beginPath(); g.roundRect(x, y, w, h, 16); g.fill();
  g.strokeStyle = stroke; g.lineWidth = 2; g.stroke();
}

function wrapText(g, text, x, y, maxW, lineH, maxLines = 4) {
  const words = text.split(' ');
  let line = '', lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y + lines * lineH);
      lines++; line = word;
      if (lines >= maxLines) return lines;
    } else line = test;
  }
  if (line && lines < maxLines) { g.fillText(line, x, y + lines * lineH); lines++; }
  return lines;
}

function button(g, state, x, y, w, h, label, action, primary = false, onParchment = false) {
  const hover = state.mouse.x >= x && state.mouse.x <= x + w
    && state.mouse.y >= y && state.mouse.y <= y + h;
  g.fillStyle = primary ? (hover ? '#ffc46b' : '#ffb84d')
    : onParchment ? (hover ? 'rgba(185,141,85,0.32)' : 'rgba(185,141,85,0.16)')
      : (hover ? 'rgba(255,246,227,0.28)' : 'rgba(255,246,227,0.14)');
  g.beginPath(); g.roundRect(x, y, w, h, 12); g.fill();
  g.strokeStyle = primary ? '#fff6e3' : onParchment ? '#b98d55' : 'rgba(255,217,138,0.7)';
  g.lineWidth = 2; g.stroke();
  g.fillStyle = primary || onParchment ? '#5d4028' : '#fff6e3';
  g.font = '700 19px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(label, x + w / 2, y + h / 2 + 1);
  state.buttons.push({ x, y, w, h, action });
}

function islandShape(g, ox, oy, scale) {
  g.beginPath();
  for (let i = 0; i <= 110; i++) {
    const a = (i / 110) * TAU;
    const r = islandRadius(a);
    const x = ox + (1900 + Math.cos(a) * 1880 * r) * scale;
    const y = oy + (1350 + Math.sin(a) * 1270 * r) * scale;
    if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
  }
  g.closePath();
}

function drawMapTerrain(g, ox, oy, scale, parchmentMode) {
  islandShape(g, ox, oy, scale);
  g.fillStyle = parchmentMode ? '#e9d49c' : '#ecd9a4';
  g.fill();
  g.save();
  islandShape(g, ox, oy, scale); g.clip();
  const grad = g.createLinearGradient(ox, oy, ox + WORLD_W * scale, oy + WORLD_H * scale);
  if (parchmentMode) {
    grad.addColorStop(0, '#cfe0ae'); grad.addColorStop(0.6, '#e3dfae'); grad.addColorStop(1, '#ecd9a4');
  } else {
    grad.addColorStop(0, '#7fb069'); grad.addColorStop(0.6, '#93bd68'); grad.addColorStop(1, '#b9c173');
  }
  g.fillStyle = grad;
  g.fillRect(ox, oy, WORLD_W * scale, WORLD_H * scale);
  // Pinewood and orchard washes.
  g.fillStyle = parchmentMode ? 'rgba(110,150,90,0.35)' : 'rgba(70,130,80,0.4)';
  g.beginPath(); g.ellipse(ox + 2140 * scale, oy + 700 * scale, 620 * scale, 380 * scale, 0, 0, TAU); g.fill();
  g.fillStyle = 'rgba(220,180,90,0.35)';
  g.beginPath(); g.ellipse(ox + 1500 * scale, oy + 2220 * scale, 560 * scale, 320 * scale, 0, 0, TAU); g.fill();
  for (const w of [LAKE, POND]) {
    g.fillStyle = '#5fb6c9';
    g.beginPath(); g.ellipse(ox + w.x * scale, oy + w.y * scale, w.rx * scale, w.ry * scale, 0, 0, TAU); g.fill();
  }
  g.restore();
  islandShape(g, ox, oy, scale);
  g.strokeStyle = parchmentMode ? 'rgba(130,100,55,0.8)' : 'rgba(255,246,227,0.65)';
  g.lineWidth = parchmentMode ? 3 : 2;
  g.stroke();
  // Road network.
  g.strokeStyle = parchmentMode ? '#b98d55' : '#e6cd9c';
  g.lineWidth = Math.max(2, 34 * scale);
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const road of ROADS) {
    g.beginPath();
    road.forEach(([x, y], i) => {
      const px = ox + x * scale, py = oy + y * scale;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    });
    g.stroke();
  }
}

function landmarkIcon(g, icon, x, y, s, colour = '#5d4028') {
  g.save();
  g.translate(x, y); g.scale(s, s);
  g.fillStyle = colour; g.strokeStyle = colour; g.lineWidth = 2.4; g.lineCap = 'round';
  if (icon === 'house') {
    g.beginPath(); g.moveTo(-8, 2); g.lineTo(0, -8); g.lineTo(8, 2); g.closePath(); g.fill();
    g.fillRect(-6, 2, 12, 8);
  } else if (icon === 'mill') {
    g.beginPath(); g.moveTo(-4, 10); g.lineTo(-2, -2); g.lineTo(2, -2); g.lineTo(4, 10); g.closePath(); g.fill();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + 0.4;
      g.beginPath(); g.moveTo(0, -4);
      g.lineTo(Math.cos(a) * 11, -4 + Math.sin(a) * 11); g.stroke();
    }
  } else if (icon === 'falls') {
    for (const dx of [-5, 0, 5]) {
      g.beginPath(); g.moveTo(dx, -10);
      g.quadraticCurveTo(dx + 3, 0, dx, 9); g.stroke();
    }
  } else if (icon === 'pine') {
    g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 4); g.lineTo(-8, 4); g.closePath(); g.fill();
    g.fillRect(-2, 4, 4, 6);
  } else if (icon === 'dome') {
    g.beginPath(); g.arc(0, 2, 9, Math.PI, 0); g.closePath(); g.fill();
    g.fillRect(-9, 2, 18, 8);
    g.beginPath(); g.moveTo(2, -6); g.lineTo(12, -13); g.stroke();
  } else if (icon === 'anchor') {
    g.beginPath(); g.arc(0, -8, 3.4, 0, TAU); g.stroke();
    g.beginPath(); g.moveTo(0, -5); g.lineTo(0, 10); g.stroke();
    g.beginPath(); g.moveTo(-7, -1); g.lineTo(7, -1); g.stroke();
    g.beginPath(); g.arc(0, 2, 8, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
  } else if (icon === 'light') {
    g.beginPath(); g.moveTo(-4, 11); g.lineTo(-2.4, -6); g.lineTo(2.4, -6); g.lineTo(4, 11); g.closePath(); g.fill();
    g.beginPath(); g.arc(0, -9, 3.6, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-11, -11); g.lineTo(-6, -9); g.moveTo(11, -11); g.lineTo(6, -9); g.stroke();
  } else if (icon === 'apple') {
    g.beginPath(); g.arc(-3.4, 2, 6, 0, TAU); g.arc(3.4, 2, 6, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(0, -3); g.quadraticCurveTo(1, -9, 5, -11); g.stroke();
  }
  g.restore();
}

let minimapBase = null;
function getMinimapBase() {
  if (minimapBase) return minimapBase;
  const c = document.createElement('canvas');
  c.width = 380; c.height = 270;
  const g = c.getContext('2d');
  g.fillStyle = '#2b7f9e'; g.fillRect(0, 0, 380, 270);
  drawMapTerrain(g, 0, 0, 0.1, false);
  minimapBase = c;
  return c;
}

function drawMinimap(g, state) {
  const cx = VIEW_W - 118, cy = 118, r = 96;
  g.save();
  g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
  g.drawImage(getMinimapBase(), cx - r, cy - r * 0.71, r * 2, r * 1.42);
  for (const l of LANDMARKS) {
    const x = cx - r + (l.x / WORLD_W) * r * 2;
    const y = cy - r * 0.71 + (l.y / WORLD_H) * r * 1.42;
    g.fillStyle = state.stamps.has(l.id) ? '#ffd166' : 'rgba(255,246,227,0.85)';
    g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill();
  }
  const quest = QUESTS[state.questIndex];
  if (quest && !state.festival) {
    const x = cx - r + (quest.x / WORLD_W) * r * 2;
    const y = cy - r * 0.71 + (quest.y / WORLD_H) * r * 1.42;
    const pulse = 1 + Math.sin(state.time * 4) * 0.25;
    g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.scale(pulse, pulse);
    g.fillStyle = '#ffb84d'; g.fillRect(-5, -5, 10, 10);
    g.strokeStyle = '#fff6e3'; g.lineWidth = 1.8; g.strokeRect(-5, -5, 10, 10);
    g.restore();
  }
  const px = cx - r + (state.player.x / WORLD_W) * r * 2;
  const py = cy - r * 0.71 + (state.player.y / WORLD_H) * r * 1.42;
  g.fillStyle = '#c94f42';
  g.beginPath(); g.arc(px, py, 6, 0, TAU); g.fill();
  g.strokeStyle = '#fff6e3'; g.lineWidth = 2.6; g.stroke();
  g.restore();
  g.strokeStyle = 'rgba(255,217,138,0.85)'; g.lineWidth = 3.5;
  g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.stroke();
  g.fillStyle = '#22303a';
  g.beginPath(); g.arc(cx, cy - r + 2, 13, 0, TAU); g.fill();
  g.fillStyle = '#ffd98a';
  g.font = '900 15px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('N', cx, cy - r + 3);
  g.font = '700 13px Georgia, serif';
  g.fillStyle = 'rgba(255,246,227,0.9)';
  g.fillText('M — full map', cx, cy + r + 16);
}

function drawQuestCard(g, state) {
  const quest = QUESTS[state.questIndex];
  panel(g, 22, 22, 392, state.festival ? 104 : 138);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffd98a';
  g.font = '700 14px Georgia, serif';
  g.fillText(state.festival ? '✦ THE LANTERN ATLAS ✦' : `✦ ERRAND ${state.questIndex + 1} OF ${QUESTS.length}`, 42, 50);
  g.fillStyle = '#fff6e3';
  g.font = '700 25px Georgia, serif';
  g.fillText(state.festival ? 'Every lantern lit!' : quest.title, 42, 80);
  g.font = '400 17px Georgia, serif';
  g.fillStyle = 'rgba(255,246,227,0.92)';
  if (state.festival) {
    g.fillText('Free to roam — the island is yours.', 42, 106);
  } else {
    wrapText(g, quest.task, 42, 106, 352, 21, 2);
    const d = Math.round(Math.hypot(quest.x - state.player.x, quest.y - state.player.y) / 10);
    g.fillStyle = '#ffd98a';
    g.font = '700 16px Georgia, serif';
    g.fillText(`◆ ${d} m   ${quest.carry ? `·  Carrying: ${quest.carry}` : ''}`, 42, 146);
  }
  // Counters under the card.
  panel(g, 22, state.festival ? 138 : 172, 392, 44, 'rgba(34,48,58,0.68)');
  g.fillStyle = '#fff6e3';
  g.font = '700 16px Georgia, serif';
  const berries = state.world.berries.filter((b) => b.taken).length;
  g.fillText(`🫐 Berries ${berries}/24`, 40, (state.festival ? 138 : 172) + 29);
  g.fillText(`✦ Stamps ${state.stamps.size}/8`, 196, (state.festival ? 138 : 172) + 29);
  const hour = state.festival ? '☾ Dusk'
    : state.dayT < 0.18 ? '☀ Morning' : state.dayT < 0.45 ? '☀ Midday'
      : state.dayT < 0.72 ? '☀ Afternoon' : state.dayT < 0.9 ? '◐ Golden' : '☾ Dusk';
  g.fillStyle = '#ffd98a';
  g.font = '700 14px Georgia, serif';
  g.textAlign = 'right';
  g.fillText(hour, 400, (state.festival ? 138 : 172) + 29);
  g.textAlign = 'left';
}

function drawCompass(g, state) {
  const quest = QUESTS[state.questIndex];
  if (!quest || state.festival) return;
  const cx = VIEW_W / 2, cy = 46;
  panel(g, cx - 150, 18, 300, 54, 'rgba(34,48,58,0.62)');
  g.fillStyle = 'rgba(255,246,227,0.75)';
  g.font = '700 15px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const dirs = [['W', -104], ['NW', -52], ['N', 0], ['NE', 52], ['E', 104]];
  for (const [label, dx] of dirs) g.fillText(label, cx + dx, cy);
  const angle = Math.atan2(quest.y - state.player.y, quest.x - state.player.x);
  const northAngle = -Math.PI / 2;
  let rel = angle - northAngle;
  while (rel > Math.PI) rel -= TAU;
  while (rel < -Math.PI) rel += TAU;
  const mx = cx + clamp(rel / (Math.PI / 2), -1, 1) * 128;
  g.save(); g.translate(mx, cy); g.rotate(Math.PI / 4);
  g.fillStyle = '#ffb84d'; g.fillRect(-7, -7, 14, 14);
  g.strokeStyle = '#fff6e3'; g.lineWidth = 2; g.strokeRect(-7, -7, 14, 14);
  g.restore();
}

function drawEdgeArrow(g, state) {
  const quest = QUESTS[state.questIndex];
  if (!quest || state.festival) return;
  const sx = quest.x - state.cam.x, sy = quest.y - state.cam.y;
  if (sx > 60 && sx < VIEW_W - 60 && sy > 60 && sy < VIEW_H - 60) return;
  const cx = VIEW_W / 2, cy = VIEW_H / 2;
  const angle = Math.atan2(sy - cy, sx - cx);
  const ex = clamp(sx, 70, VIEW_W - 70), ey = clamp(sy, 110, VIEW_H - 90);
  g.save(); g.translate(ex, ey); g.rotate(angle);
  g.fillStyle = '#ffb84d';
  g.beginPath();
  g.moveTo(24, 0); g.lineTo(-12, -15); g.lineTo(-5, 0); g.lineTo(-12, 15);
  g.closePath(); g.fill();
  g.strokeStyle = '#fff6e3'; g.lineWidth = 2.5; g.stroke();
  g.restore();
  const d = Math.round(Math.hypot(quest.x - state.player.x, quest.y - state.player.y) / 10);
  g.fillStyle = '#fff6e3';
  g.font = '700 15px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`${d} m`, ex, ey + 30);
}

export function drawHud(g, state) {
  state.buttons = [];
  if (state.phase === 'play' || state.phase === 'pause' || state.phase === 'map') {
    drawQuestCard(g, state);
    drawMinimap(g, state);
    drawCompass(g, state);
    drawEdgeArrow(g, state);
    // Controls ribbon.
    panel(g, VIEW_W / 2 - 330, VIEW_H - 48, 660, 36, 'rgba(34,48,58,0.55)', 'rgba(255,217,138,0.3)');
    g.fillStyle = 'rgba(255,246,227,0.92)';
    g.font = '600 15px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(state.player.onBike
      ? 'WASD / arrows — ride   ·   Shift — pedal hard   ·   E — hop off   ·   M — map   ·   P — pause'
      : 'WASD / arrows — walk   ·   Shift — run   ·   E — talk / bicycle   ·   M — map   ·   P — pause',
    VIEW_W / 2, VIEW_H - 29);
  }

  if (state.hint && state.phase === 'play') {
    g.font = '700 18px Georgia, serif';
    const w = g.measureText(state.hint).width + 64;
    panel(g, VIEW_W / 2 - w / 2, VIEW_H - 118, w, 46, 'rgba(93,64,40,0.92)', '#ffd98a');
    g.fillStyle = '#fff6e3';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(state.hint, VIEW_W / 2, VIEW_H - 94);
  }

  if (state.toast && state.toastTimer > 0) {
    const a = clamp(state.toastTimer, 0, 1);
    g.globalAlpha = a;
    g.font = '700 21px Georgia, serif';
    const w = g.measureText(state.toast).width + 72;
    panel(g, VIEW_W / 2 - w / 2, 92, w, 52, 'rgba(31,111,107,0.92)', '#ffd98a');
    g.fillStyle = '#fff6e3';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(state.toast, VIEW_W / 2, 119);
    g.globalAlpha = 1;
  }

  if (state.dialogue && state.dialogueTimer > 0 && state.phase === 'play') {
    const { who, lines } = state.dialogue;
    panel(g, 190, VIEW_H - 238, 900, 128, 'rgba(246,231,200,0.97)', '#b98d55');
    g.fillStyle = '#c94f42';
    g.beginPath(); g.arc(248, VIEW_H - 174, 34, 0, TAU); g.fill();
    g.strokeStyle = '#fff6e3'; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = '#fff6e3';
    g.font = '900 30px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(who.charAt(0), 248, VIEW_H - 172);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillStyle = '#8c4a3a';
    g.font = '700 16px Georgia, serif';
    g.fillText(who.toUpperCase(), 304, VIEW_H - 204);
    g.fillStyle = '#33424e';
    g.font = '400 20px Georgia, serif';
    let y = VIEW_H - 176;
    for (const line of lines) y += wrapText(g, line, 304, y, 740, 26, 2) * 26;
  }
}

export function drawMap(g, state) {
  state.buttons = [];
  g.fillStyle = 'rgba(16,34,44,0.72)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  const px = 92, py = 36, pw = VIEW_W - 184, ph = VIEW_H - 72;
  g.fillStyle = COLOURS.parchment;
  g.beginPath(); g.roundRect(px, py, pw, ph, 22); g.fill();
  g.strokeStyle = '#b98d55'; g.lineWidth = 5; g.stroke();
  g.strokeStyle = 'rgba(185,141,85,0.55)'; g.lineWidth = 2;
  g.beginPath(); g.roundRect(px + 14, py + 14, pw - 28, ph - 28, 16); g.stroke();

  g.fillStyle = '#5d4028';
  g.font = '700 34px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('✦  The Lantern Atlas  ✦', VIEW_W / 2, py + 52);
  g.font = 'italic 400 17px Georgia, serif';
  g.fillStyle = '#8a6a48';
  g.fillText('Bramblewick Isle — every road, lantern and landmark', VIEW_W / 2, py + 74);

  const scale = 0.186;
  const ox = VIEW_W / 2 - (WORLD_W * scale) / 2;
  const oy = py + 94;
  // Sea wash inside the parchment.
  g.fillStyle = '#bfe0e2';
  g.beginPath(); g.roundRect(ox - 26, oy - 14, WORLD_W * scale + 52, WORLD_H * scale + 30, 18); g.fill();
  drawMapTerrain(g, ox, oy, scale, true);

  // Unexplored country stays under a soft mist.
  g.save();
  islandShape(g, ox, oy, scale); g.clip();
  g.fillStyle = 'rgba(240,238,230,0.52)';
  const cell = 100;
  for (let cx = 0; cx < WORLD_W / cell; cx++) {
    for (let cy = 0; cy < WORLD_H / cell; cy++) {
      if (!state.explored.has(`${cx},${cy}`)) {
        g.fillRect(ox + cx * cell * scale, oy + cy * cell * scale, cell * scale + 1, cell * scale + 1);
      }
    }
  }
  g.restore();

  // The dashed lantern route for the current errand.
  const quest = QUESTS[state.questIndex];
  if (quest && !state.festival) {
    g.strokeStyle = '#c94f42';
    g.lineWidth = 4.5;
    g.setLineDash([13, 10]);
    g.lineDashOffset = -state.time * 34;
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath();
    const pts = [[state.player.x, state.player.y], ...quest.route];
    pts.forEach(([x, y], i) => {
      const mx = ox + x * scale, my = oy + y * scale;
      if (i === 0) g.moveTo(mx, my); else g.lineTo(mx, my);
    });
    g.stroke();
    g.setLineDash([]);
  }

  // Landmarks with icons and names.
  for (const l of LANDMARKS) {
    const x = ox + l.x * scale, y = oy + l.y * scale;
    g.fillStyle = state.stamps.has(l.id) ? '#ffb84d' : '#fff6e3';
    g.beginPath(); g.arc(x, y, 17, 0, TAU); g.fill();
    g.strokeStyle = '#8a6a48'; g.lineWidth = 2.5; g.stroke();
    landmarkIcon(g, l.icon, x, y, 1.05);
    g.font = '700 16px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    const tw = g.measureText(l.name).width;
    g.fillStyle = 'rgba(246,231,200,0.88)';
    g.beginPath(); g.roundRect(x - tw / 2 - 7, y + 19, tw + 14, 23, 7); g.fill();
    g.fillStyle = '#5d4028';
    g.fillText(l.name, x, y + 36);
  }

  // Destination star and Wren's marker.
  if (quest && !state.festival) {
    const x = ox + quest.x * scale, y = oy + quest.y * scale;
    const pulse = 1 + Math.sin(state.time * 4) * 0.18;
    g.save(); g.translate(x, y - 30); g.scale(pulse, pulse);
    g.fillStyle = '#c94f42';
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const r = i % 2 ? 8 : 17;
      const sx = Math.cos(a) * r, sy = Math.sin(a) * r;
      if (i === 0) g.moveTo(sx, sy); else g.lineTo(sx, sy);
    }
    g.closePath(); g.fill();
    g.strokeStyle = '#fff6e3'; g.lineWidth = 2.4; g.stroke();
    g.restore();
  }
  const pxm = ox + state.player.x * scale, pym = oy + state.player.y * scale;
  g.fillStyle = '#1f6f6b';
  g.beginPath(); g.arc(pxm, pym, 11, 0, TAU); g.fill();
  g.strokeStyle = '#fff6e3'; g.lineWidth = 3.5; g.stroke();
  g.fillStyle = '#fff6e3';
  g.font = '900 13px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('W', pxm, pym + 1);
  g.font = '700 15px Georgia, serif';
  g.fillStyle = '#1f6f6b';
  g.fillText('You are here', pxm + 46, pym - 20);

  // Compass rose.
  const rx = px + pw - 86, ry = py + 158;
  g.strokeStyle = '#8a6a48'; g.lineWidth = 2;
  g.beginPath(); g.arc(rx, ry, 34, 0, TAU); g.stroke();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 ? 20 : 32;
    g.fillStyle = i === 0 ? '#c94f42' : '#b98d55';
    g.beginPath();
    g.moveTo(rx + Math.cos(a - Math.PI / 2) * len, ry + Math.sin(a - Math.PI / 2) * len);
    g.lineTo(rx + Math.cos(a) * 6, ry + Math.sin(a) * 6);
    g.lineTo(rx - Math.cos(a) * 6, ry - Math.sin(a) * 6);
    g.closePath(); g.fill();
  }
  g.fillStyle = '#5d4028';
  g.font = '900 17px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('N', rx, ry - 48);

  // Errand strip along the bottom.
  const sy = py + ph - 64;
  g.fillStyle = 'rgba(93,64,40,0.92)';
  g.beginPath(); g.roundRect(px + 34, sy, pw - 68, 46, 12); g.fill();
  g.fillStyle = '#fff6e3';
  g.font = '700 18px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const berries = state.world.berries.filter((b) => b.taken).length;
  g.fillText(state.festival
    ? `Every lantern lit  ·  Glowberries ${berries}/24  ·  Atlas stamps ${state.stamps.size}/8  ·  M / Esc — close`
    : `★ ${quest.task}  ·  follow the dashed lantern route  ·  M / Esc — close`,
  VIEW_W / 2, sy + 24);
  button(g, state, px + pw - 150, py + 30, 112, 42, 'Close ✕', 'closeMap', true);
}

export function drawTitle(g, state) {
  state.buttons = [];
  const grad = g.createLinearGradient(0, 0, 640, 0);
  grad.addColorStop(0, 'rgba(16,38,48,0.88)');
  grad.addColorStop(0.75, 'rgba(16,38,48,0.62)');
  grad.addColorStop(1, 'rgba(16,38,48,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 720, VIEW_H);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#ffd98a';
  g.font = '700 17px Georgia, serif';
  g.fillText('✦  A COURIER\u2019S ROUND ON BRAMBLEWICK ISLE  ✦', 64, 108);
  g.fillStyle = '#fff6e3';
  g.font = '900 76px Georgia, serif';
  g.fillText('The Lantern', 60, 188);
  g.fillText('Atlas', 60, 266);
  g.fillStyle = '#ffb84d';
  g.fillRect(64, 288, 190, 5);
  g.fillStyle = 'rgba(255,246,227,0.94)';
  g.font = '400 20px Georgia, serif';
  wrapText(g, 'You are Wren, the island courier. Walk the lantern roads or ride your bicycle from village to windmill, pinewood to observatory, harbour to lighthouse — and light every lantern before the festival.', 64, 330, 500, 29, 5);
  button(g, state, 64, 492, 250, 58, '▶  Begin the round', 'start', true);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillStyle = 'rgba(255,246,227,0.85)';
  g.font = '600 16px Georgia, serif';
  g.fillText('WASD / arrows — move · Shift — run · E — talk & bicycle', 64, 592);
  g.fillText('M — full map · P — pause · R — restart · Mouse — hold to stroll', 64, 620);
  g.fillStyle = '#ffd98a';
  g.font = 'italic 400 16px Georgia, serif';
  g.fillText('Seven errands · eight landmarks · twenty-four glowberries', 64, 656);
}

export function drawPause(g, state) {
  state.buttons = [];
  g.fillStyle = 'rgba(16,34,44,0.66)';
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  panel(g, VIEW_W / 2 - 240, 190, 480, 340, 'rgba(246,231,200,0.98)', '#b98d55');
  g.fillStyle = '#5d4028';
  g.font = '900 44px Georgia, serif';
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillText('Paused', VIEW_W / 2, 262);
  g.font = '400 18px Georgia, serif';
  g.fillStyle = '#8a6a48';
  g.fillText('The lanterns will wait for you, Wren.', VIEW_W / 2, 296);
  const berries = state.world.berries.filter((b) => b.taken).length;
  g.fillStyle = '#33424e';
  g.font = '700 18px Georgia, serif';
  g.fillText(`Errand ${Math.min(state.questIndex + 1, QUESTS.length)} of ${QUESTS.length}  ·  Glowberries ${berries}/24  ·  Stamps ${state.stamps.size}/8`, VIEW_W / 2, 338);
  // Buttons need dark text on parchment: draw manually via button() variants.
  button(g, state, VIEW_W / 2 - 150, 368, 300, 54, '▶  Keep exploring', 'resume', true);
  button(g, state, VIEW_W / 2 - 150, 438, 300, 54, '↺  Restart the round', 'restart', false, true);
}

export function drawFestival(g, state) {
  if (!state.showFestivalPanel) return;
  const berries = state.world.berries.filter((b) => b.taken).length;
  const mins = Math.floor(state.elapsed / 60);
  const secs = Math.floor(state.elapsed % 60).toString().padStart(2, '0');
  panel(g, VIEW_W / 2 - 330, 40, 660, 212, 'rgba(246,231,200,0.97)', '#b98d55');
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.fillStyle = '#c94f42';
  g.font = '700 15px Georgia, serif';
  g.fillText('✦  THE FESTIVAL OF LANTERNS  ✦', VIEW_W / 2, 74);
  g.fillStyle = '#5d4028';
  g.font = '900 40px Georgia, serif';
  g.fillText('The Lantern Atlas is complete!', VIEW_W / 2, 118);
  g.fillStyle = '#33424e';
  g.font = '400 18px Georgia, serif';
  g.fillText(`Seven errands done in ${mins}:${secs} · Glowberries ${berries}/24 · Atlas stamps ${state.stamps.size}/8`, VIEW_W / 2, 150);
  button(g, state, VIEW_W / 2 - 300, 170, 285, 52, '✦  Keep exploring', 'keepExploring', true);
  button(g, state, VIEW_W / 2 + 15, 170, 285, 52, '↺  Ride it again', 'restart', false, true);
}
