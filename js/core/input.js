/* Keyboard / pointer input with edge detection. */
(function (G) {
  'use strict';

  const KEYMAP = {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    up: ['ArrowUp', 'KeyW'],
    down: ['ArrowDown', 'KeyS'],
    jump: ['Space'],
    attack: ['KeyJ', 'KeyZ'],
    guard: ['KeyK', 'KeyX'],
    dash: ['KeyL', 'ShiftLeft', 'ShiftRight'],
    interact: ['KeyE', 'Enter'],
    heal: ['KeyH', 'KeyQ'],
    pause: ['Escape', 'KeyP'],
    confirm: ['Enter', 'Space', 'KeyJ', 'KeyZ'],
    cancel: ['Escape', 'KeyK', 'KeyX'],
    mute: ['KeyM'],
    debug: ['F2']
  };

  const Input = {
    keys: Object.create(null),
    pressed: Object.create(null),
    released: Object.create(null),
    anyPressed: false,
    pointer: { x: 480, y: 270, down: false, pressed: false, worldX: 0, worldY: 0 },
    _touch: { left: false, right: false, jump: false, attack: false },
    enabled: true,

    init(canvas) {
      const self = this;
      window.addEventListener('keydown', (e) => {
        if (e.code === 'F2' || e.code === 'Tab') e.preventDefault();
        if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
        if (!self.keys[e.code]) self.pressed[e.code] = true;
        self.keys[e.code] = true;
        self.anyPressed = true;
      });
      window.addEventListener('keyup', (e) => {
        self.keys[e.code] = false;
        self.released[e.code] = true;
      });
      window.addEventListener('blur', () => { self.keys = Object.create(null); });

      const toLocal = (ev) => {
        const t = ev.touches ? ev.touches[0] : ev;
        if (G.Gfx && G.Gfx.toLogical) return G.Gfx.toLogical(t.clientX, t.clientY);
        const r = canvas.getBoundingClientRect();
        return {
          x: (t.clientX - r.left) / r.width * 960,
          y: (t.clientY - r.top) / r.height * 540
        };
      };
      window.addEventListener('pointermove', (e) => {
        const p = toLocal(e); self.pointer.x = p.x; self.pointer.y = p.y;
      });
      window.addEventListener('pointerdown', (e) => {
        const p = toLocal(e); self.pointer.x = p.x; self.pointer.y = p.y;
        self.pointer.down = true; self.pointer.pressed = true; self.anyPressed = true;
      });
      window.addEventListener('pointerup', () => { self.pointer.down = false; });
    },

    down(action) {
      const list = KEYMAP[action];
      if (list) for (const k of list) if (this.keys[k]) return true;
      if (action === 'left') return this._touch.left;
      if (action === 'right') return this._touch.right;
      if (action === 'jump') return this._touch.jump;
      if (action === 'attack') return this._touch.attack;
      return false;
    },

    justPressed(action) {
      const list = KEYMAP[action];
      if (!list) return false;
      for (const k of list) if (this.pressed[k]) return true;
      if (action === 'confirm' && this.pointer.pressed) return true;
      return false;
    },

    justReleased(action) {
      const list = KEYMAP[action];
      if (!list) return false;
      for (const k of list) if (this.released[k]) return true;
      return false;
    },

    /** Call once per frame, after all updates. */
    endFrame() {
      this.pressed = Object.create(null);
      this.released = Object.create(null);
      this.pointer.pressed = false;
      this.anyPressed = false;
    },

    consume(action) {
      const list = KEYMAP[action] || [];
      for (const k of list) this.pressed[k] = false;
    }
  };

  G.Input = Input;
})(window.G);
