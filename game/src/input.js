// Keyboard and mouse state. Held keys live in `down`; one-shot presses are
// queued in `pressed` and drained by the game each frame.
export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = [];
    this.mouse = { x: 0, y: 0, down: false, clicked: null };
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.push(k);
      this.down.add(k);
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.down.clear());
    const toLocal = (e) => {
      const r = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * (canvas.width / r.width),
        y: (e.clientY - r.top) * (canvas.height / r.height),
      };
    };
    canvas.addEventListener('pointermove', (e) => {
      const p = toLocal(e);
      this.mouse.x = p.x; this.mouse.y = p.y;
    });
    canvas.addEventListener('pointerdown', (e) => {
      const p = toLocal(e);
      this.mouse.x = p.x; this.mouse.y = p.y;
      this.mouse.down = true;
      this.mouse.clicked = p;
    });
    window.addEventListener('pointerup', () => { this.mouse.down = false; });
    canvas.addEventListener('pointerleave', () => { this.mouse.down = false; });
  }

  axis() {
    let x = 0, y = 0;
    if (this.down.has('a') || this.down.has('arrowleft')) x -= 1;
    if (this.down.has('d') || this.down.has('arrowright')) x += 1;
    if (this.down.has('w') || this.down.has('arrowup')) y -= 1;
    if (this.down.has('s') || this.down.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
  }

  get running() { return this.down.has('shift'); }

  drain() {
    const out = this.pressed;
    this.pressed = [];
    const click = this.mouse.clicked;
    this.mouse.clicked = null;
    return { keys: out, click };
  }
}
