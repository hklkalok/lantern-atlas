// Canvas painting of the island: ground crop, depth-sorted scenery,
// landmarks with moving parts, Wren, villagers, sheep and the bicycle.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, LANDMARKS, QUESTS } from './config.js';
import { clamp, TAU } from './random.js';

export function dayDarkness(dayT) {
  // dayT 0 = dawn, 0.5 = noon, 1 = deep dusk; the cycle wraps gently.
  const sun = Math.sin(clamp(dayT, 0, 1) * Math.PI);
  return clamp(0.42 - sun * 0.5, 0, 0.42);
}

function shadow(g, x, y, rx, ry, alpha = 0.20) {
  g.fillStyle = `rgba(30,50,35,${alpha})`;
  g.beginPath(); g.ellipse(x + rx * 0.35, y + ry * 0.5, rx, ry, 0, 0, TAU); g.fill();
}

function drawTree(g, t, time) {
  const sway = Math.sin(time * 0.9 + t.seed) * 2.2;
  shadow(g, t.x, t.y, 34 * t.s, 12 * t.s);
  g.strokeStyle = '#6d4a2f'; g.lineCap = 'round';
  g.lineWidth = 9 * t.s;
  g.beginPath(); g.moveTo(t.x, t.y); g.lineTo(t.x + sway * 0.4, t.y - 26 * t.s); g.stroke();
  const cx = t.x + sway, cy = t.y - 52 * t.s;
  if (t.kind === 'pine') {
    const greens = ['#2e6b4f', '#35795a', '#3f8a64'];
    for (let i = 0; i < 3; i++) {
      const w = (52 - i * 13) * t.s, top = cy - 58 * t.s + i * 30 * t.s;
      g.fillStyle = greens[i];
      g.beginPath();
      g.moveTo(cx - w / 2, top + 44 * t.s);
      g.quadraticCurveTo(cx, top - 16 * t.s, cx + w / 2, top + 44 * t.s);
      g.quadraticCurveTo(cx, top + 30 * t.s, cx - w / 2, top + 44 * t.s);
      g.fill();
    }
    return;
  }
  const palettes = {
    oak: ['#4e8f4a', '#5da354', '#74b862'],
    autumn: ['#c96f35', '#dd8a3d', '#eda94f'],
    blossom: ['#e8a7bf', '#f2bfd2', '#f9d7e4'],
    apple: ['#4e8f4a', '#5da354', '#74b862'],
  };
  const pal = palettes[t.kind] || palettes.oak;
  const blobs = [[0, -18, 34], [-26, 2, 26], [26, 2, 27], [-12, -34, 24], [14, -32, 23], [0, 8, 28]];
  blobs.forEach(([dx, dy, r], i) => {
    g.fillStyle = pal[i % 3];
    g.beginPath(); g.arc(cx + dx * t.s, cy + dy * t.s, r * t.s, 0, TAU); g.fill();
  });
  g.fillStyle = 'rgba(255,255,255,0.16)';
  g.beginPath(); g.arc(cx - 14 * t.s, cy - 30 * t.s, 17 * t.s, 0, TAU); g.fill();
  if (t.kind === 'apple') {
    g.fillStyle = '#d64541';
    for (let i = 0; i < 9; i++) {
      const a = t.seed + i * 2.4;
      g.beginPath();
      g.arc(cx + Math.cos(a) * 30 * t.s, cy + Math.sin(a) * 24 * t.s, 4.2 * t.s, 0, TAU);
      g.fill();
    }
  }
}

function drawHouse(g, h, time) {
  shadow(g, h.x, h.y + h.h / 2, h.w * 0.62, 17);
  g.save();
  g.translate(h.x, h.y); g.rotate(h.rot || 0);
  const w = h.w, hh = h.h;
  g.fillStyle = h.wall;
  g.beginPath(); g.roundRect(-w / 2, -hh / 2 + 16, w, hh - 8, 7); g.fill();
  g.strokeStyle = 'rgba(110,80,50,0.35)'; g.lineWidth = 2; g.stroke();
  // Roof with ridge, eaves and shingle lines.
  g.fillStyle = h.roof;
  g.beginPath();
  g.moveTo(-w / 2 - 13, -hh / 2 + 26);
  g.lineTo(-w * 0.30, -hh / 2 - 26);
  g.lineTo(w * 0.30, -hh / 2 - 26);
  g.lineTo(w / 2 + 13, -hh / 2 + 26);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.18)';
  for (let i = 1; i < 4; i++) {
    const y = -hh / 2 - 26 + i * 13;
    g.beginPath(); g.moveTo(-w / 2 - 13 + i * 9, y); g.lineTo(w / 2 + 13 - i * 9, y); g.stroke();
  }
  g.fillStyle = 'rgba(255,255,255,0.20)';
  g.beginPath(); g.roundRect(-w * 0.30, -hh / 2 - 29, w * 0.6, 7, 3); g.fill();
  // Chimney.
  g.fillStyle = '#9a8a7a';
  g.fillRect(w * 0.24, -hh / 2 - 44, 15, 24);
  g.fillStyle = '#7d6f60'; g.fillRect(w * 0.24 - 2, -hh / 2 - 47, 19, 6);
  // Door and glowing windows.
  g.fillStyle = '#6d4a2f';
  g.beginPath(); g.roundRect(-11, hh / 2 - 38, 22, 38, 9); g.fill();
  g.fillStyle = '#ffd98a';
  g.beginPath(); g.arc(6, hh / 2 - 19, 2.6, 0, TAU); g.fill();
  for (const wx of [-w / 2 + 16, w / 2 - 32]) {
    g.fillStyle = '#ffe9b0';
    g.beginPath(); g.roundRect(wx, -2, 17, 20, 3); g.fill();
    g.strokeStyle = '#8a6a48'; g.lineWidth = 2.4; g.stroke();
    g.beginPath(); g.moveTo(wx + 8.5, -2); g.lineTo(wx + 8.5, 18); g.stroke();
    g.fillStyle = '#c94f42';
    for (let f = 0; f < 3; f++) {
      g.beginPath(); g.arc(wx + 3 + f * 6, 22 + Math.sin(time * 2 + f) * 0.6, 3, 0, TAU); g.fill();
    }
  }
  g.restore();
}

function drawWindmill(g, x, y, time) {
  shadow(g, x, y + 52, 66, 18);
  g.fillStyle = '#f3e6c8';
  g.beginPath();
  g.moveTo(x - 44, y + 58); g.lineTo(x - 27, y - 78);
  g.lineTo(x + 27, y - 78); g.lineTo(x + 44, y + 58);
  g.closePath(); g.fill();
  g.strokeStyle = 'rgba(120,90,55,0.4)'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#b5503c';
  g.beginPath();
  g.moveTo(x - 36, y - 74); g.quadraticCurveTo(x, y - 128, x + 36, y - 74);
  g.closePath(); g.fill();
  g.fillStyle = '#6d4a2f';
  g.beginPath(); g.roundRect(x - 13, y + 18, 26, 40, 11); g.fill();
  g.fillStyle = '#ffe9b0';
  g.beginPath(); g.roundRect(x - 9, y - 42, 18, 22, 4); g.fill();
  g.strokeStyle = '#8a6a48'; g.lineWidth = 2.5; g.stroke();
  // Four lattice sails turning in the breeze.
  const hubX = x, hubY = y - 92;
  for (let i = 0; i < 4; i++) {
    const a = time * 0.55 + (i * Math.PI) / 2 + 0.4;
    const tipX = hubX + Math.cos(a) * 104, tipY = hubY + Math.sin(a) * 104;
    const px = -Math.sin(a), py = Math.cos(a);
    g.strokeStyle = '#7d5a38'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(hubX, hubY); g.lineTo(tipX, tipY); g.stroke();
    g.fillStyle = 'rgba(255,246,227,0.92)';
    g.beginPath();
    g.moveTo(hubX + Math.cos(a) * 26, hubY + Math.sin(a) * 26);
    g.lineTo(tipX, tipY);
    g.lineTo(tipX + px * 30, tipY + py * 30);
    g.lineTo(hubX + Math.cos(a) * 26 + px * 30, hubY + Math.sin(a) * 26 + py * 30);
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(125,90,56,0.55)'; g.lineWidth = 2; g.stroke();
  }
  g.fillStyle = '#5d4028';
  g.beginPath(); g.arc(hubX, hubY, 10, 0, TAU); g.fill();
  // Sacks and barrels at the foot.
  for (const [dx, dy] of [[-62, 52], [-44, 62], [58, 56]]) {
    g.fillStyle = '#c9a86a';
    g.beginPath(); g.ellipse(x + dx, y + dy, 15, 12, 0, 0, TAU); g.fill();
    g.strokeStyle = 'rgba(120,90,50,0.5)'; g.lineWidth = 2; g.stroke();
  }
}

function drawLighthouse(g, x, y, time, dark) {
  shadow(g, x, y + 66, 58, 16);
  // Rocky point.
  g.fillStyle = '#8d9494';
  for (const [dx, dy, r] of [[-52, 62, 30], [48, 66, 34], [0, 76, 40], [-80, 78, 20], [82, 80, 22]]) {
    g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.55, 0.2, 0, TAU); g.fill();
  }
  // Striped tower.
  for (let i = 0; i < 5; i++) {
    const y0 = y + 62 - i * 34, w0 = 40 - i * 3.4;
    g.fillStyle = i % 2 ? '#f6efe0' : '#c94f42';
    g.beginPath();
    g.moveTo(x - w0, y0); g.lineTo(x - w0 + 3.4, y0 - 34);
    g.lineTo(x + w0 - 3.4, y0 - 34); g.lineTo(x + w0, y0);
    g.closePath(); g.fill();
  }
  g.fillStyle = '#33424e';
  g.beginPath(); g.roundRect(x - 30, y - 122, 60, 14, 5); g.fill();
  g.fillStyle = '#ffd98a';
  g.beginPath(); g.roundRect(x - 19, y - 152, 38, 32, 5); g.fill();
  g.strokeStyle = '#33424e'; g.lineWidth = 3.5; g.stroke();
  g.fillStyle = '#33424e';
  g.beginPath();
  g.moveTo(x - 26, y - 150); g.quadraticCurveTo(x, y - 188, x + 26, y - 150);
  g.closePath(); g.fill();
  g.fillStyle = '#6d4a2f';
  g.beginPath(); g.roundRect(x - 11, y + 26, 22, 36, 10); g.fill();
  // Rotating beam, strongest at dusk.
  const glow = 0.25 + dark * 1.6;
  const a = time * 0.45;
  const grad = g.createRadialGradient(x, y - 136, 8, x, y - 136, 150);
  grad.addColorStop(0, `rgba(255,217,138,${0.75 * glow})`);
  grad.addColorStop(1, 'rgba(255,217,138,0)');
  g.fillStyle = grad;
  g.beginPath(); g.arc(x, y - 136, 150, 0, TAU); g.fill();
  for (const dir of [a, a + Math.PI]) {
    g.fillStyle = `rgba(255,226,160,${0.20 * glow})`;
    g.beginPath();
    g.moveTo(x, y - 136);
    g.lineTo(x + Math.cos(dir - 0.10) * 560, y - 136 + Math.sin(dir - 0.10) * 560);
    g.lineTo(x + Math.cos(dir + 0.10) * 560, y - 136 + Math.sin(dir + 0.10) * 560);
    g.closePath(); g.fill();
  }
}

function drawObservatory(g, x, y, time) {
  shadow(g, x, y + 58, 88, 20);
  // Broken ring of old columns.
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.4;
    if (i === 3) continue;
    const cx = x + Math.cos(a) * 108, cy = y + 34 + Math.sin(a) * 40;
    const hgt = 34 + ((i * 37) % 30);
    g.fillStyle = '#cfc4ae';
    g.fillRect(cx - 8, cy - hgt, 16, hgt);
    g.fillStyle = '#b8ab90'; g.fillRect(cx - 11, cy - hgt - 7, 22, 8);
    g.strokeStyle = 'rgba(90,80,60,0.4)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(cx - 3, cy - hgt + 4); g.lineTo(cx - 3, cy - 3); g.stroke();
  }
  g.fillStyle = '#e6dcc4';
  g.beginPath(); g.roundRect(x - 62, y - 34, 124, 92, 10); g.fill();
  g.strokeStyle = 'rgba(110,95,70,0.45)'; g.lineWidth = 2.5; g.stroke();
  // Verdigris dome with a slit and brass telescope.
  g.fillStyle = '#4e8a84';
  g.beginPath(); g.arc(x, y - 30, 66, Math.PI, 0); g.closePath(); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)';
  g.beginPath(); g.arc(x - 22, y - 62, 26, Math.PI * 0.9, Math.PI * 1.7); g.fill();
  g.strokeStyle = 'rgba(30,70,66,0.5)'; g.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    g.beginPath(); g.moveTo(x + i * 26, y - 30);
    g.quadraticCurveTo(x + i * 30, y - 78, x + i * 12, y - 94); g.stroke();
  }
  g.fillStyle = '#22303a';
  g.save();
  g.translate(x + 8, y - 84); g.rotate(-0.62 + Math.sin(time * 0.2) * 0.03);
  g.fillRect(0, -7, 66, 14);
  g.fillStyle = '#c9973f'; g.fillRect(52, -9, 16, 18);
  g.restore();
  g.fillStyle = '#6d4a2f';
  g.beginPath(); g.roundRect(x - 13, y + 16, 26, 42, 11); g.fill();
  g.fillStyle = '#ffe9b0';
  for (const wx of [x - 46, x + 30]) {
    g.beginPath(); g.roundRect(wx, y - 8, 17, 21, 8); g.fill();
  }
}

function drawWaterfall(g, x, y, time) {
  // Cliff face behind the falls.
  g.fillStyle = '#8d9494';
  g.beginPath();
  g.moveTo(x - 150, y + 90); g.lineTo(x - 128, y - 90);
  g.quadraticCurveTo(x - 40, y - 140, x + 60, y - 118);
  g.lineTo(x + 140, y + 90); g.closePath(); g.fill();
  g.fillStyle = '#7a8282';
  for (const [dx, dy, w, h] of [[-110, -40, 60, 90], [58, -70, 66, 120], [-30, 30, 70, 60]]) {
    g.beginPath(); g.ellipse(x + dx, y + dy, w / 2, h / 2, 0.3, 0, TAU); g.fill();
  }
  g.fillStyle = '#6da35e';
  g.beginPath(); g.ellipse(x - 20, y - 122, 120, 30, 0, 0, TAU); g.fill();
  // Animated sheet of water.
  const grad = g.createLinearGradient(x, y - 110, x, y + 130);
  grad.addColorStop(0, '#cdeef5'); grad.addColorStop(0.6, '#8fd4e6'); grad.addColorStop(1, '#e8fbff');
  g.fillStyle = grad;
  g.beginPath();
  g.moveTo(x - 34, y - 108); g.lineTo(x + 30, y - 108);
  g.quadraticCurveTo(x + 42, y + 20, x + 36, y + 128);
  g.lineTo(x - 40, y + 128);
  g.quadraticCurveTo(x - 46, y + 10, x - 34, y - 108);
  g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3.4; g.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    const lx = x - 26 + i * 11;
    const off = (time * 260 + i * 47) % 210;
    g.beginPath(); g.moveTo(lx, y - 100 + off);
    g.lineTo(lx + 2, y - 64 + off); g.stroke();
  }
  // Foam and drifting mist at the foot.
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + time * 0.7;
    const fx = x + Math.cos(a) * (30 + (i % 3) * 16);
    const fy = y + 132 + Math.sin(a) * 10;
    g.fillStyle = `rgba(255,255,255,${0.55 - (i % 3) * 0.12})`;
    g.beginPath(); g.ellipse(fx, fy, 26, 11, 0, 0, TAU); g.fill();
  }
}

function drawCamp(g, x, y, time) {
  for (const [dx, dy, col] of [[-105, 26, '#c96f35'], [105, 30, '#3e7d74'], [-40, -52, '#7a5a8c']]) {
    shadow(g, x + dx, y + dy + 30, 46, 12);
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x + dx - 48, y + dy + 32);
    g.lineTo(x + dx, y + dy - 44);
    g.lineTo(x + dx + 48, y + dy + 32);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath();
    g.moveTo(x + dx - 15, y + dy + 32);
    g.lineTo(x + dx, y + dy - 12);
    g.lineTo(x + dx + 15, y + dy + 32);
    g.closePath(); g.fill();
    g.strokeStyle = '#6d4a2f'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(x + dx, y + dy - 44); g.lineTo(x + dx, y + dy - 58); g.stroke();
    g.fillStyle = '#ffd166';
    g.beginPath();
    g.moveTo(x + dx, y + dy - 58);
    g.lineTo(x + dx + 20 + Math.sin(time * 5 + dx) * 3, y + dy - 51);
    g.lineTo(x + dx, y + dy - 44);
    g.fill();
  }
  // Camp fire with dancing flames.
  g.fillStyle = '#8d9494';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    g.beginPath(); g.arc(x + Math.cos(a) * 30, y + 18 + Math.sin(a) * 13, 8, 0, TAU); g.fill();
  }
  g.strokeStyle = '#6d4a2f'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 18, y + 26); g.lineTo(x + 18, y + 14); g.stroke();
  g.beginPath(); g.moveTo(x - 16, y + 12); g.lineTo(x + 18, y + 27); g.stroke();
  for (let i = 0; i < 3; i++) {
    const fh = 30 + Math.sin(time * 9 + i * 2.1) * 7 - i * 6;
    g.fillStyle = ['#e86a2a', '#f49c2e', '#ffd166'][i];
    g.beginPath();
    g.moveTo(x - 13 + i * 5, y + 20);
    g.quadraticCurveTo(x + Math.sin(time * 7 + i) * 5, y + 20 - fh, x + 13 - i * 5, y + 20);
    g.closePath(); g.fill();
  }
}

function drawHarbour(g, x, y, time) {
  // Timber dock reaching into the bay.
  g.fillStyle = '#9a7448';
  g.beginPath(); g.roundRect(x + 90, y - 16, 250, 40, 6); g.fill();
  g.strokeStyle = 'rgba(90,62,35,0.6)'; g.lineWidth = 3;
  for (let dx = 104; dx < 335; dx += 30) {
    g.beginPath(); g.moveTo(x + dx, y - 16); g.lineTo(x + dx, y + 24); g.stroke();
  }
  for (const dx of [120, 210, 310]) {
    g.fillStyle = '#7d5a38';
    g.beginPath(); g.ellipse(x + dx, y + 30, 9, 13, 0, 0, TAU); g.fill();
  }
  // Two bobbing boats with striped sails.
  const boats = [[x + 215, y + 105, '#c94f42', 1], [x + 330, y - 95, '#38618c', -1]];
  for (const [bx, by, col, flip] of boats) {
    const bob = Math.sin(time * 1.4 + bx) * 4;
    g.save(); g.translate(bx, by + bob); g.scale(flip, 1);
    g.fillStyle = 'rgba(20,60,80,0.25)';
    g.beginPath(); g.ellipse(4, 26, 58, 12, 0, 0, TAU); g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(-58, 0); g.lineTo(58, 0); g.lineTo(38, 26); g.lineTo(-38, 26);
    g.closePath(); g.fill();
    g.fillStyle = '#f6efe0'; g.fillRect(-58, -7, 116, 8);
    g.strokeStyle = '#6d4a2f'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -92); g.stroke();
    g.fillStyle = '#fff6e3';
    g.beginPath(); g.moveTo(4, -90); g.lineTo(4, -12); g.lineTo(46, -12); g.closePath(); g.fill();
    g.fillStyle = col;
    g.beginPath(); g.moveTo(4, -62); g.lineTo(4, -40); g.lineTo(30, -40); g.closePath(); g.fill();
    g.fillStyle = '#f2bfd2';
    g.beginPath(); g.moveTo(-4, -84); g.lineTo(-4, -16); g.lineTo(-34, -16); g.closePath(); g.fill();
    g.restore();
  }
  // Crates, barrels and a market stall.
  for (const [dx, dy] of [[-120, 78], [-88, 88], [-104, 52]]) {
    g.fillStyle = '#b98d55';
    g.beginPath(); g.roundRect(x + dx, y + dy, 34, 30, 4); g.fill();
    g.strokeStyle = 'rgba(90,62,35,0.6)'; g.lineWidth = 2.5; g.stroke();
    g.beginPath(); g.moveTo(x + dx, y + dy); g.lineTo(x + dx + 34, y + dy + 30); g.stroke();
  }
  for (const [dx, dy] of [[70, 86], [102, 92]]) {
    g.fillStyle = '#8a6238';
    g.beginPath(); g.ellipse(x + dx, y + dy, 15, 18, 0, 0, TAU); g.fill();
    g.strokeStyle = '#5d4028'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(x + dx, y + dy, 15, 7, 0, 0, TAU); g.stroke();
  }
}

function drawVillageCentre(g, x, y, time, festival) {
  // The old well.
  shadow(g, x, y + 26, 42, 12);
  g.fillStyle = '#a8a29a';
  g.beginPath(); g.ellipse(x, y + 14, 36, 20, 0, 0, TAU); g.fill();
  g.fillStyle = '#3f7d96';
  g.beginPath(); g.ellipse(x, y + 10, 27, 14, 0, 0, TAU); g.fill();
  g.strokeStyle = '#6d4a2f'; g.lineWidth = 6; g.lineCap = 'round';
  g.beginPath(); g.moveTo(x - 32, y + 16); g.lineTo(x - 32, y - 44); g.stroke();
  g.beginPath(); g.moveTo(x + 32, y + 16); g.lineTo(x + 32, y - 44); g.stroke();
  g.fillStyle = '#b5503c';
  g.beginPath();
  g.moveTo(x - 48, y - 40); g.lineTo(x, y - 72); g.lineTo(x + 48, y - 40);
  g.closePath(); g.fill();
  g.strokeStyle = '#8a6a48'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(x, y - 44); g.lineTo(x, y - 12 + Math.sin(time * 1.6) * 2); g.stroke();
  g.fillStyle = '#7d5a38'; g.fillRect(x - 8, y - 14 + Math.sin(time * 1.6) * 2, 16, 13);
  // Market stalls with striped awnings.
  for (const [dx, dy, col] of [[-165, 66, '#c94f42'], [168, 60, '#3e7d74']]) {
    shadow(g, x + dx, y + dy + 34, 52, 12);
    g.fillStyle = '#a87c4f';
    g.beginPath(); g.roundRect(x + dx - 46, y + dy, 92, 34, 5); g.fill();
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? '#fff6e3' : col;
      g.beginPath();
      g.moveTo(x + dx - 54 + i * 18, y + dy - 6);
      g.lineTo(x + dx - 44 + i * 18, y + dy - 38);
      g.lineTo(x + dx - 26 + i * 18, y + dy - 38);
      g.lineTo(x + dx - 36 + i * 18, y + dy - 6);
      g.closePath(); g.fill();
    }
    const goods = ['#e86a2a', '#d64541', '#f4b942', '#7fb069', '#c94f42', '#eda94f'];
    goods.forEach((c, i) => {
      g.fillStyle = c;
      g.beginPath(); g.arc(x + dx - 34 + i * 14, y + dy + 14, 6.5, 0, TAU); g.fill();
    });
  }
  if (festival) {
    // Bunting strung across the green.
    const cols = ['#ff8fab', '#ffd166', '#7fd0d8', '#c39bd3', '#ff9e6d'];
    for (const [x0, y0, x1, y1] of [[x - 230, y - 70, x + 230, y - 80], [x - 200, y + 90, x + 210, y + 80]]) {
      g.strokeStyle = 'rgba(90,70,45,0.7)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x0, y0);
      g.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + 56, x1, y1); g.stroke();
      for (let i = 1; i < 14; i++) {
        const t = i / 14;
        const bx = x0 + (x1 - x0) * t;
        const by = y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 52;
        g.fillStyle = cols[i % cols.length];
        g.beginPath();
        g.moveTo(bx - 10, by); g.lineTo(bx + 10, by);
        g.lineTo(bx, by + 22 + Math.sin(time * 4 + i) * 2);
        g.closePath(); g.fill();
      }
    }
  }
}

function drawPerson(g, p, time) {
  const bob = p.moving ? Math.abs(Math.sin(p.walkPhase)) * 4 : Math.sin(time * 2 + (p.seed || 0)) * 1.2;
  const swing = p.moving ? Math.sin(p.walkPhase) * 11 : 0;
  shadow(g, p.x, p.y + 4, 17, 6, 0.26);
  g.save();
  g.translate(p.x, p.y - bob);
  g.scale(p.dir || 1, 1);
  // Legs and boots.
  g.strokeStyle = p.trousers || '#4a5a6a'; g.lineWidth = 8; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-4, -16); g.lineTo(-4 + swing, -1); g.stroke();
  g.beginPath(); g.moveTo(5, -16); g.lineTo(5 - swing, -1); g.stroke();
  g.fillStyle = '#5d4028';
  g.beginPath(); g.ellipse(-3 + swing, 0, 7, 3.6, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(6 - swing, 0, 7, 3.6, 0, 0, TAU); g.fill();
  // Coat with belt and satchel.
  g.fillStyle = p.coat;
  g.beginPath(); g.roundRect(-13, -46, 27, 34, 9); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)';
  g.beginPath(); g.roundRect(-13, -46, 10, 34, 8); g.fill();
  g.fillStyle = '#5d4028'; g.fillRect(-13, -24, 27, 5);
  g.fillStyle = '#ffd98a'; g.fillRect(-2, -24, 6, 5);
  if (p.satchel) {
    g.fillStyle = '#a87c4f';
    g.beginPath(); g.roundRect(-21, -34, 15, 17, 4); g.fill();
    g.fillStyle = '#8a6238'; g.fillRect(-21, -34, 15, 6);
  }
  // Arms.
  g.strokeStyle = p.coat; g.lineWidth = 8;
  g.beginPath(); g.moveTo(-11, -40); g.lineTo(-16 - swing * 0.7, -20); g.stroke();
  g.beginPath(); g.moveTo(12, -40); g.lineTo(17 + swing * 0.7, -20); g.stroke();
  g.fillStyle = p.skin;
  g.beginPath(); g.arc(-16 - swing * 0.7, -19, 4.4, 0, TAU); g.fill();
  g.beginPath(); g.arc(17 + swing * 0.7, -19, 4.4, 0, TAU); g.fill();
  // Head, hair, hat and scarf.
  g.fillStyle = p.skin;
  g.beginPath(); g.arc(1, -58, 13, 0, TAU); g.fill();
  g.fillStyle = p.hair;
  g.beginPath(); g.arc(-1, -63, 13, Math.PI * 0.85, Math.PI * 2.05); g.fill();
  if (p.bun) { g.beginPath(); g.arc(-12, -66, 6.5, 0, TAU); g.fill(); }
  if (p.beard) {
    g.beginPath(); g.ellipse(5, -50, 8, 10, 0.2, 0, TAU); g.fill();
  }
  g.fillStyle = '#22303a';
  g.beginPath(); g.arc(7, -58, 1.9, 0, TAU); g.fill();
  g.strokeStyle = 'rgba(160,90,70,0.8)'; g.lineWidth = 1.8;
  g.beginPath(); g.arc(6, -52, 4, 0.2, 1.5); g.stroke();
  g.fillStyle = 'rgba(255,150,140,0.55)';
  g.beginPath(); g.arc(3, -53, 3.6, 0, TAU); g.fill();
  if (p.hat) {
    g.fillStyle = p.hat;
    g.beginPath(); g.ellipse(0, -68, 19, 5.5, -0.06, 0, TAU); g.fill();
    g.beginPath(); g.roundRect(-10, -84, 21, 17, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-10, -72, 21, 4);
  }
  if (p.scarf) {
    g.fillStyle = p.scarf;
    g.beginPath(); g.roundRect(-11, -49, 24, 8, 4); g.fill();
    const flutter = Math.sin(time * 6 + (p.seed || 0)) * 3;
    g.beginPath();
    g.moveTo(-9, -44);
    g.quadraticCurveTo(-26, -38 + flutter, -31, -24 + flutter);
    g.lineTo(-20, -22);
    g.quadraticCurveTo(-16, -34, -4, -40);
    g.closePath(); g.fill();
  }
  g.restore();
}

function drawBike(g, bike, rider, time) {
  const { x, y, angle } = bike;
  shadow(g, x, y + 6, 42, 9, 0.24);
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  const wheel = (wx) => {
    g.strokeStyle = '#33424e'; g.lineWidth = 4.5;
    g.beginPath(); g.arc(wx, 0, 17, 0, TAU); g.stroke();
    g.strokeStyle = 'rgba(120,140,150,0.8)'; g.lineWidth = 1.6;
    for (let i = 0; i < 4; i++) {
      const a = bike.wheelSpin + (i * Math.PI) / 2;
      g.beginPath();
      g.moveTo(wx + Math.cos(a) * 15, Math.sin(a) * 15);
      g.lineTo(wx - Math.cos(a) * 15, -Math.sin(a) * 15);
      g.stroke();
    }
    g.fillStyle = '#c9973f';
    g.beginPath(); g.arc(wx, 0, 3.4, 0, TAU); g.fill();
  };
  wheel(-30); wheel(32);
  // Coral frame, basket and lantern.
  g.strokeStyle = '#d95f4b'; g.lineWidth = 5.5; g.lineCap = 'round';
  g.beginPath(); g.moveTo(-30, 0); g.lineTo(-6, -20); g.lineTo(24, -18); g.lineTo(32, 0); g.stroke();
  g.beginPath(); g.moveTo(-6, -20); g.lineTo(2, 2); g.lineTo(-30, 0); g.stroke();
  g.beginPath(); g.moveTo(2, 2); g.lineTo(24, -18); g.stroke();
  g.strokeStyle = '#5d4028'; g.lineWidth = 4.5;
  g.beginPath(); g.moveTo(-12, -27); g.lineTo(0, -27); g.stroke();
  g.beginPath(); g.moveTo(24, -18); g.lineTo(28, -30); g.stroke();
  g.beginPath(); g.moveTo(20, -31); g.quadraticCurveTo(30, -36, 36, -29); g.stroke();
  g.fillStyle = '#b98d55';
  g.beginPath(); g.roundRect(30, -24, 24, 18, 4); g.fill();
  g.strokeStyle = 'rgba(90,62,35,0.6)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#ff8fab';
  for (let i = 0; i < 4; i++) {
    g.beginPath(); g.arc(35 + i * 5.5, -25, 3.6, 0, TAU); g.fill();
  }
  const lampGlow = g.createRadialGradient(40, -12, 2, 40, -12, 34);
  lampGlow.addColorStop(0, 'rgba(255,217,138,0.85)');
  lampGlow.addColorStop(1, 'rgba(255,217,138,0)');
  g.fillStyle = lampGlow;
  g.beginPath(); g.arc(40, -12, 34, 0, TAU); g.fill();
  g.fillStyle = '#ffd98a';
  g.beginPath(); g.arc(40, -12, 5, 0, TAU); g.fill();
  g.restore();

  if (rider) {
    const pedal = Math.sin(bike.wheelSpin * 1.4) * 8;
    const up = { x: x + Math.sin(angle) * 4, y: y - 6 };
    shadow(g, x, y + 8, 20, 6, 0.18);
    g.save();
    g.translate(up.x, up.y);
    g.scale(Math.cos(angle) >= 0 ? 1 : -1, 1);
    g.strokeStyle = '#3c5a66'; g.lineWidth = 8; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-2, -30); g.lineTo(8, -16 + pedal * 0.5); g.lineTo(4 + pedal, -2); g.stroke();
    g.beginPath(); g.moveTo(-2, -30); g.lineTo(6, -16 - pedal * 0.5); g.lineTo(4 - pedal, -2); g.stroke();
    g.fillStyle = '#1f6f6b';
    g.beginPath(); g.roundRect(-14, -62, 28, 36, 10); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath(); g.roundRect(-14, -62, 10, 36, 8); g.fill();
    g.strokeStyle = '#1f6f6b'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(8, -56); g.lineTo(28, -38); g.stroke();
    g.fillStyle = '#f2c49b';
    g.beginPath(); g.arc(29, -37, 4.6, 0, TAU); g.fill();
    g.fillStyle = '#a87c4f';
    g.beginPath(); g.roundRect(-23, -50, 15, 17, 4); g.fill();
    g.fillStyle = '#f2c49b';
    g.beginPath(); g.arc(2, -74, 13, 0, TAU); g.fill();
    g.fillStyle = '#5d3a26';
    g.beginPath(); g.arc(0, -79, 13, Math.PI * 0.85, Math.PI * 2.05); g.fill();
    g.beginPath(); g.arc(-11, -82, 6.5, 0, TAU); g.fill();
    g.fillStyle = '#22303a';
    g.beginPath(); g.arc(8, -74, 1.9, 0, TAU); g.fill();
    g.fillStyle = '#c94f42';
    g.beginPath(); g.roundRect(-10, -65, 24, 8, 4); g.fill();
    const flutter = Math.sin(time * 9) * 4;
    g.beginPath();
    g.moveTo(-8, -60);
    g.quadraticCurveTo(-30, -56 + flutter, -40, -42 + flutter);
    g.lineTo(-28, -40);
    g.quadraticCurveTo(-20, -50, -4, -56);
    g.closePath(); g.fill();
    g.restore();
  }
}

function drawSheep(g, s, time) {
  const bob = s.moving ? Math.abs(Math.sin(time * 7 + s.seed)) * 2.5 : 0;
  shadow(g, s.x, s.y + 8, 22, 7, 0.2);
  g.save();
  g.translate(s.x, s.y - bob);
  g.scale(s.dir, 1);
  g.strokeStyle = '#5d5148'; g.lineWidth = 4.5; g.lineCap = 'round';
  const step = s.moving ? Math.sin(time * 7 + s.seed) * 5 : 0;
  g.beginPath(); g.moveTo(-12, 6); g.lineTo(-12 + step, 15); g.stroke();
  g.beginPath(); g.moveTo(10, 6); g.lineTo(10 - step, 15); g.stroke();
  g.fillStyle = '#f6efe0';
  for (const [dx, dy, r] of [[-14, -4, 13], [0, -10, 16], [14, -4, 13], [-6, 2, 14], [8, 2, 14]]) {
    g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill();
  }
  g.fillStyle = 'rgba(200,185,160,0.5)';
  g.beginPath(); g.arc(-4, 4, 12, 0, TAU); g.fill();
  g.fillStyle = '#5d5148';
  g.beginPath(); g.ellipse(26, -6, 9, 7.5, 0.2, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(20, -13, 6, 3.4, -0.6, 0, TAU); g.fill();
  g.fillStyle = '#fff';
  g.beginPath(); g.arc(28, -8, 2.2, 0, TAU); g.fill();
  g.fillStyle = '#22303a';
  g.beginPath(); g.arc(28.6, -8, 1.2, 0, TAU); g.fill();
  g.restore();
}

const SIGNPOSTS = [
  { x: 1180, y: 1810, text: 'Windmill →' },
  { x: 2380, y: 1360, text: 'Harbour →' },
  { x: 1900, y: 1080, text: 'Pinewood ↑' },
  { x: 3140, y: 1880, text: 'Lighthouse ↓' },
  { x: 1260, y: 2160, text: 'Orchard →' },
  { x: 830, y: 1180, text: 'Mistfall ↑' },
];

export function drawWorld(g, state) {
  const { world, cam, time } = state;
  const dark = dayDarkness(state.dayT);
  g.save();
  g.translate(-cam.x, -cam.y);
  g.drawImage(world.ground, cam.x, cam.y, VIEW_W, VIEW_H, cam.x, cam.y, VIEW_W, VIEW_H);

  const inView = (x, y, m = 180) => x > cam.x - m && x < cam.x + VIEW_W + m
    && y > cam.y - m && y < cam.y + VIEW_H + m;

  // Glowberries with a soft halo.
  for (const b of world.berries) {
    if (b.taken || !inView(b.x, b.y, 60)) continue;
    const pulse = 0.7 + Math.sin(time * 3 + b.seed) * 0.3;
    const grad = g.createRadialGradient(b.x, b.y - 12, 2, b.x, b.y - 12, 30);
    grad.addColorStop(0, `rgba(255,170,220,${0.65 * pulse})`);
    grad.addColorStop(1, 'rgba(255,170,220,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(b.x, b.y - 12, 30, 0, TAU); g.fill();
    g.strokeStyle = '#4e7d4a'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(b.x, b.y + 4); g.quadraticCurveTo(b.x + 3, b.y - 6, b.x, b.y - 12); g.stroke();
    g.fillStyle = '#e86aa8';
    for (const [dx, dy] of [[-6, -10], [6, -10], [0, -17]]) {
      g.beginPath(); g.arc(b.x + dx, b.y + dy, 6, 0, TAU); g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath(); g.arc(b.x - 2, b.y - 19, 2, 0, TAU); g.fill();
  }

  // Lantern posts along the roads.
  for (const l of world.lanterns) {
    if (!inView(l.x, l.y, 90)) continue;
    if (dark > 0.04 || state.festival) {
      const grad = g.createRadialGradient(l.x, l.y - 44, 3, l.x, l.y - 44, 74);
      grad.addColorStop(0, `rgba(255,200,110,${0.35 + dark * 0.8})`);
      grad.addColorStop(1, 'rgba(255,200,110,0)');
      g.fillStyle = grad;
      g.beginPath(); g.arc(l.x, l.y - 44, 74, 0, TAU); g.fill();
    }
    g.strokeStyle = '#5d4a33'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(l.x, l.y); g.lineTo(l.x, l.y - 46); g.stroke();
    g.fillStyle = '#33424e';
    g.beginPath(); g.roundRect(l.x - 9, l.y - 60, 18, 20, 4); g.fill();
    g.fillStyle = '#ffd98a';
    g.beginPath(); g.roundRect(l.x - 6, l.y - 57, 12, 14, 3); g.fill();
    g.fillStyle = '#33424e';
    g.beginPath();
    g.moveTo(l.x - 12, l.y - 58); g.lineTo(l.x, l.y - 70); g.lineTo(l.x + 12, l.y - 58);
    g.closePath(); g.fill();
  }

  for (const s of SIGNPOSTS) {
    if (!inView(s.x, s.y, 120)) continue;
    g.strokeStyle = '#6d4a2f'; g.lineWidth = 6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x, s.y - 52); g.stroke();
    g.fillStyle = '#a87c4f';
    g.beginPath(); g.roundRect(s.x - 52, s.y - 76, 104, 27, 6); g.fill();
    g.strokeStyle = 'rgba(90,62,35,0.6)'; g.lineWidth = 2.5; g.stroke();
    g.fillStyle = '#fff6e3';
    g.font = '700 15px Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(s.text, s.x, s.y - 62);
  }

  // Depth-sorted scenery and characters.
  const items = [];
  for (const t of world.trees) if (inView(t.x, t.y, 130)) items.push({ y: t.y, draw: () => drawTree(g, t, time) });
  for (const h of world.houses) if (inView(h.x, h.y, 170)) items.push({ y: h.y + h.h / 2, draw: () => drawHouse(g, h, time) });
  for (const r of world.rocks) {
    if (!inView(r.x, r.y, 70)) continue;
    items.push({
      y: r.y,
      draw: () => {
        shadow(g, r.x, r.y + 6, 20 * r.s, 7 * r.s, 0.16);
        g.fillStyle = '#98a0a0';
        g.beginPath();
        g.moveTo(r.x - 20 * r.s, r.y + 6 * r.s);
        g.lineTo(r.x - 10 * r.s, r.y - 14 * r.s);
        g.lineTo(r.x + 8 * r.s, r.y - 18 * r.s);
        g.lineTo(r.x + 21 * r.s, r.y + 5 * r.s);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.28)';
        g.beginPath();
        g.moveTo(r.x - 10 * r.s, r.y - 14 * r.s);
        g.lineTo(r.x + 8 * r.s, r.y - 18 * r.s);
        g.lineTo(r.x + 4 * r.s, r.y - 4 * r.s);
        g.closePath(); g.fill();
      },
    });
  }
  const lm = Object.fromEntries(LANDMARKS.map((l) => [l.id, l]));
  const structures = [
    [lm.windmill, () => drawWindmill(g, lm.windmill.x, lm.windmill.y, time)],
    [lm.lighthouse, () => drawLighthouse(g, lm.lighthouse.x, lm.lighthouse.y, time, dark)],
    [lm.observatory, () => drawObservatory(g, lm.observatory.x, lm.observatory.y, time)],
    [lm.waterfall, () => drawWaterfall(g, lm.waterfall.x, lm.waterfall.y, time)],
    [lm.pinewood, () => drawCamp(g, lm.pinewood.x, lm.pinewood.y, time)],
    [lm.harbour, () => drawHarbour(g, lm.harbour.x, lm.harbour.y, time)],
    [lm.village, () => drawVillageCentre(g, lm.village.x, lm.village.y, time, state.festival)],
  ];
  for (const [l, draw] of structures) {
    if (inView(l.x, l.y, 420)) items.push({ y: l.y + 60, draw });
  }
  for (const s of state.sheep) if (inView(s.x, s.y, 80)) items.push({ y: s.y, draw: () => drawSheep(g, s, time) });
  for (const n of state.npcs) {
    if (!inView(n.x, n.y, 90)) continue;
    items.push({
      y: n.y,
      draw: () => {
        drawPerson(g, n, time);
        const quest = QUESTS[state.questIndex];
        if (quest && !state.festival && Math.hypot(n.x - quest.x, n.y - quest.y) < 70) {
          const bob = Math.sin(time * 4) * 4;
          g.fillStyle = '#ffb84d';
          g.beginPath(); g.arc(n.x, n.y - 104 + bob, 14, 0, TAU); g.fill();
          g.strokeStyle = '#fff6e3'; g.lineWidth = 3; g.stroke();
          g.fillStyle = '#5d4028';
          g.font = '900 19px Georgia, serif';
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('!', n.x, n.y - 103 + bob);
        }
      },
    });
  }
  if (!state.player.onBike && inView(state.bike.x, state.bike.y, 120)) {
    items.push({ y: state.bike.y, draw: () => drawBike(g, state.bike, false, time) });
  }
  items.push({
    y: state.player.y + 2,
    draw: () => {
      if (state.player.onBike) drawBike(g, state.bike, true, time);
      else drawPerson(g, state.player, time);
    },
  });
  items.sort((a, b) => a.y - b.y);
  for (const item of items) item.draw();

  // Golden quest marker over the current destination.
  const quest = QUESTS[state.questIndex];
  if (quest && state.phase === 'play' && !state.festival && inView(quest.x, quest.y, 60)) {
    const bob = Math.sin(time * 3.2) * 6;
    g.strokeStyle = `rgba(255,184,77,${0.55 + Math.sin(time * 4) * 0.25})`;
    g.lineWidth = 3.5;
    g.beginPath(); g.ellipse(quest.x, quest.y + 8, 44, 16, 0, 0, TAU); g.stroke();
    g.save();
    g.translate(quest.x, quest.y - 118 + bob);
    g.rotate(Math.PI / 4);
    g.fillStyle = '#ffb84d';
    g.beginPath(); g.roundRect(-13, -13, 26, 26, 5); g.fill();
    g.strokeStyle = '#fff6e3'; g.lineWidth = 3.5; g.stroke();
    g.restore();
    g.fillStyle = '#fff6e3';
    g.beginPath(); g.arc(quest.x, quest.y - 118 + bob, 4.5, 0, TAU); g.fill();
  }

  // Particles: petals, dust, splashes, festival confetti, chimney smoke.
  for (const p of state.particles) {
    const a = clamp(p.life / p.maxLife, 0, 1);
    g.globalAlpha = a * (p.alpha ?? 1);
    g.fillStyle = p.colour;
    if (p.shape === 'rect') {
      g.save(); g.translate(p.x, p.y); g.rotate(p.rot || 0);
      g.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      g.restore();
    } else {
      g.beginPath(); g.arc(p.x, p.y, p.size, 0, TAU); g.fill();
    }
  }
  g.globalAlpha = 1;

  // Butterflies working the flower meadows, wings flapping fast.
  for (const b of state.butterflies) {
    if (!inView(b.x, b.y, 60)) continue;
    const flap = Math.abs(Math.sin(time * 11 + b.seed)) * 0.85 + 0.15;
    const by = b.y + Math.sin(time * 2.4 + b.seed) * 9;
    g.fillStyle = b.colour;
    for (const side of [-1, 1]) {
      g.beginPath();
      g.ellipse(b.x + side * 7 * flap, by - 3, 8 * flap, 5.5, side * -0.5, 0, TAU);
      g.fill();
      g.beginPath();
      g.ellipse(b.x + side * 6 * flap, by + 4, 6.5 * flap, 4.5, side * 0.5, 0, TAU);
      g.fill();
    }
    g.strokeStyle = '#33424e'; g.lineWidth = 2.6; g.lineCap = 'round';
    g.beginPath(); g.moveTo(b.x, by - 6); g.lineTo(b.x, by + 7); g.stroke();
  }

  // Drifting cloud shadows, then the clouds themselves high above.
  for (const c of state.clouds) {
    if (!inView(c.x, c.y, 420)) continue;
    g.fillStyle = 'rgba(40,70,60,0.13)';
    for (const [dx, dy, r] of c.puffs) {
      g.beginPath(); g.ellipse(c.x + dx + 60, c.y + dy + 90, r, r * 0.42, 0, 0, TAU); g.fill();
    }
  }
  g.restore();

  // Time-of-day wash and a soft vignette.
  if (dark > 0.01) {
    g.fillStyle = `rgba(24,32,72,${dark})`;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
    const warm = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 240, VIEW_W / 2, VIEW_H / 2, 760);
    warm.addColorStop(0, 'rgba(255,180,90,0.10)');
    warm.addColorStop(1, 'rgba(255,180,90,0)');
    g.fillStyle = warm;
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  } else if (state.dayT < 0.16 || state.dayT > 0.84) {
    g.fillStyle = 'rgba(255,170,90,0.10)';
    g.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const vig = g.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 420, VIEW_W / 2, VIEW_H / 2, 860);
  vig.addColorStop(0, 'rgba(10,30,40,0)');
  vig.addColorStop(1, 'rgba(10,30,40,0.26)');
  g.fillStyle = vig;
  g.fillRect(0, 0, VIEW_W, VIEW_H);
  void WORLD_W; void WORLD_H;
}
