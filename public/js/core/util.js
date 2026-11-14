/* The Crow's Dream — shared utilities. Classic scripts, global namespace G. */
window.G = window.G || {};

(function (G) {
  'use strict';

  const U = {
    clamp(v, a, b) { return v < a ? a : v > b ? b : v; },
    lerp(a, b, t) { return a + (b - a) * t; },
    /** Frame-rate independent exponential smoothing. */
    damp(a, b, lambda, dt) { return b + (a - b) * Math.exp(-lambda * dt); },
    sign(v) { return v < 0 ? -1 : v > 0 ? 1 : 0; },
    approach(v, target, step) {
      if (v < target) return Math.min(v + step, target);
      if (v > target) return Math.max(v - step, target);
      return target;
    },
    dist(ax, ay, bx, by) { return Math.hypot(bx - ax, by - ay); },
    aabb(a, b) {
      return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    },
    circleRect(cx, cy, r, rx, ry, rw, rh) {
      const nx = U.clamp(cx, rx, rx + rw);
      const ny = U.clamp(cy, ry, ry + rh);
      return (cx - nx) * (cx - nx) + (cy - ny) * (cy - ny) <= r * r;
    },
    overlap(a, b) {
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      return { ox, oy, hit: ox > 0 && oy > 0 };
    },
    /** Deterministic seeded RNG (mulberry32). */
    rng(seed) {
      let s = seed >>> 0;
      return function () {
        s = (s + 0x6D2B79F5) >>> 0;
        let t = s;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    },
    rand(rng, a, b) { return a + rng() * (b - a); },
    randInt(rng, a, b) { return Math.floor(a + rng() * (b - a + 1)); },
    pick(rng, arr) { return arr[Math.floor(rng() * arr.length) % arr.length]; },
    easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); },
    easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; },
    easeOutBack(t) { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    /** Wraps a value into [0, len). */
    wrap(v, len) { return ((v % len) + len) % len; },
    hexToRgb(hex) {
      const h = hex.replace('#', '');
      const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
      return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
    },
    rgba(hex, a) {
      const c = U.hexToRgb(hex);
      return `rgba(${c.r},${c.g},${c.b},${a})`;
    },
    mix(hexA, hexB, t) {
      const a = U.hexToRgb(hexA), b = U.hexToRgb(hexB);
      const r = Math.round(U.lerp(a.r, b.r, t));
      const g = Math.round(U.lerp(a.g, b.g, t));
      const bl = Math.round(U.lerp(a.b, b.b, t));
      return `rgb(${r},${g},${bl})`;
    },
    formatTime(sec) {
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}:${s.toString().padStart(2, '0')}`;
    },
    roman(n) {
      const map = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
      let out = '';
      for (const [v, sym] of map) { while (n >= v) { out += sym; n -= v; } }
      return out || 'I';
    }
  };

  G.U = U;
})(window.G);
