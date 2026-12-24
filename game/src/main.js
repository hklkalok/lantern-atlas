// Boot, canvas sizing, the frame loop and top-level key handling.
import { VIEW_W, VIEW_H } from './config.js';
import { createState, update, interact } from './game.js';
import { drawWorld } from './render.js';
import { drawHud, drawMap, drawTitle, drawPause, drawFestival } from './hud.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const g = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 7;
let state = createState(seed);
const input = new Input(canvas);
const sound = new SoundBank();
const shotName = params.get('shot');
const isShot = shotName ? applyShot(state, shotName) : false;

function restart() {
  const keepPhase = 'play';
  state = createState(seed);
  state.phase = keepPhase;
  sound.page();
}

function handleAction(action) {
  if (action === 'start') {
    sound.ensure();
    state.phase = 'play';
    state.toast = '✦ Meet Elder Mara by the village well';
    state.toastTimer = 4;
    sound.questDone();
  } else if (action === 'resume') {
    state.phase = 'play';
  } else if (action === 'restart') {
    restart();
  } else if (action === 'closeMap') {
    state.phase = 'play';
    sound.page();
  } else if (action === 'keepExploring') {
    state.showFestivalPanel = false;
  }
}

function handleKeys(keys, click) {
  if (click) {
    sound.ensure();
    const hit = state.buttons.find((b) => click.x >= b.x && click.x <= b.x + b.w
      && click.y >= b.y && click.y <= b.y + b.h);
    if (hit) { handleAction(hit.action); return; }
    if (state.phase === 'title') { handleAction('start'); return; }
  }
  for (const key of keys) {
    if (key === 'enter' || key === ' ') {
      sound.ensure();
      if (state.phase === 'title') handleAction('start');
      else if (state.phase === 'pause') handleAction('resume');
    } else if (key === 'e' && state.phase === 'play') {
      sound.ensure();
      interact(state, sound);
    } else if (key === 'm' && (state.phase === 'play' || state.phase === 'map')) {
      state.phase = state.phase === 'map' ? 'play' : 'map';
      sound.ensure();
      sound.page();
    } else if (key === 'escape') {
      if (state.phase === 'map') state.phase = 'play';
      else if (state.phase === 'pause') state.phase = 'play';
    } else if (key === 'p') {
      if (state.phase === 'play') state.phase = 'pause';
      else if (state.phase === 'pause') state.phase = 'play';
    } else if (key === 'r' && state.phase !== 'title') {
      restart();
    } else if (key === 'b' && state.player.onBike) {
      sound.ensure();
      sound.bell();
    } else if (key === 'n') {
      sound.ensure();
      const muted = sound.toggleMute();
      state.toast = muted ? 'Sound off — press N for sound' : 'Sound on';
      state.toastTimer = 2.4;
    }
  }
}

let last = performance.now();
let frames = 0;
let statusTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const { keys, click } = input.drain();
  if (keys.length || click) handleKeys(keys, click);
  // Screenshot poses hold still so the render is identical every time.
  if (!isShot) update(state, dt, input, sound);
  else state.mouse = input.mouse;

  drawWorld(g, state);
  if (state.phase === 'title') drawTitle(g, state);
  else if (state.phase === 'map') drawMap(g, state);
  else {
    drawHud(g, state);
    if (state.phase === 'pause') drawPause(g, state);
    else drawFestival(g, state);
  }

  statusTimer -= dt;
  if (statusTimer <= 0) {
    statusTimer = 1.2;
    statusEl.textContent = state.festival
      ? 'The festival is under way. Every lantern is lit.'
      : `Errand ${Math.min(state.questIndex + 1, 7)} of 7. Press M for the map, E to talk.`;
  }
  frames++;
  if (isShot && frames >= 4) window.__shotReady = true;
}
requestAnimationFrame(frame);

// A small handle for local play-testing in the console.
window.__lanternAtlas = {
  get state() { return state; },
  restart,
};
