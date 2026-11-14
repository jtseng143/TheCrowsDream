/* Camera, particles, floating text, and screen effects. */
(function (G) {
  'use strict';
  const U = G.U;
  const W = 960, H = 540;

  const Camera = {
    x: 0, y: 0, shake: 0, ox: 0, oy: 0,
    bounds: { w: 960, h: 540 },
    lookX: 0,

    reset(x, y, bw, bh) {
      this.x = x - W / 2;
      this.y = y - H / 2 - 20;
      this.bounds.w = bw || 960;
      this.bounds.h = bh || 540;
      this.shake = 0;
      this.lookX = 0;
      this.clampToBounds();
    },

    follow(target, dt, opts) {
      opts = opts || {};
      this.lookX = U.damp(this.lookX, (target.facing || 0) * 70, 1.6, dt);
      const desiredX = target.x + target.w / 2 + this.lookX - W / 2;
      const desiredY = target.y + target.h / 2 - 30 + (opts.yOffset || 0) - H / 2;
      this.x = U.damp(this.x, desiredX, 7.5, dt);
      this.y = U.damp(this.y, desiredY, 4.2, dt);
      this.clampToBounds();
      this.updateShake(dt);
    },

    clampToBounds() {
      const bw = Math.max(W, this.bounds.w);
      const bh = Math.max(H, this.bounds.h);
      this.x = U.clamp(this.x, 0, bw - W);
      this.y = U.clamp(this.y, -40, bh - H + 40);
    },

    updateShake(dt) {
      if (this.shake > 0) {
        this.shake = Math.max(0, this.shake - dt * Math.max(18, this.shake * 3.4));
        this.ox = (Math.random() * 2 - 1) * this.shake;
        this.oy = (Math.random() * 2 - 1) * this.shake;
      } else {
        this.ox = 0; this.oy = 0;
      }
    },

    kick(amount) {
      this.shake = Math.min(26, Math.max(this.shake, amount));
    },

    screenToWorld(px, py) {
      return { x: px + this.x, y: py + this.y };
    }
  };
  const Particles = {
    list: [],
    max: 520,

    clear() { this.list.length = 0; },

    spawn(p) {
      if (this.list.length >= this.max) this.list.shift();
      const life = p.life || 1;
      this.list.push({
        x: p.x, y: p.y,
        vx: p.vx || 0, vy: p.vy || 0,
        ax: p.ax || 0, ay: p.ay || 0,
        drag: p.drag == null ? 1 : p.drag,
        grav: p.grav || 0,
        life, maxLife: life,
        size: p.size || 2,
        endSize: p.endSize == null ? p.size || 2 : p.endSize,
        color: p.color || '#ffffff',
        endColor: p.endColor || null,
        type: p.type || 'dot',
        rot: p.rot || 0, vr: p.vr || 0,
        flicker: p.flicker || 0,
        additive: p.additive !== false,
        alpha: p.alpha == null ? 1 : p.alpha,
        delay: p.delay || 0
      });
      return this.list[this.list.length - 1];
    },

    burst(x, y, count, opts) {
      opts = opts || {};
      for (let i = 0; i < count; i++) {
        const a = (opts.angle == null ? Math.random() * Math.PI * 2 : opts.angle + (Math.random() - 0.5) * (opts.spread || 1.6));
        const sp = U.rand(Math.random, opts.speedMin || 40, opts.speedMax || 200);
        this.spawn({
          x: x + (Math.random() - 0.5) * (opts.jitter || 4),
          y: y + (Math.random() - 0.5) * (opts.jitter || 4),
          vx: Math.cos(a) * sp + (opts.vx || 0),
          vy: Math.sin(a) * sp + (opts.vy || 0),
          life: U.rand(Math.random, opts.lifeMin || 0.3, opts.lifeMax || 0.9),
          size: U.rand(Math.random, opts.sizeMin || 1.5, opts.sizeMax || 3.5),
          endSize: opts.endSize == null ? 0 : opts.endSize,
          color: opts.colors ? opts.colors[Math.floor(Math.random() * opts.colors.length)] : (opts.color || '#ffd9a0'),
          grav: opts.grav || 0,
          drag: opts.drag == null ? 0.94 : opts.drag,
          type: opts.type || 'dot',
          additive: opts.additive,
          alpha: opts.alpha
        });
      }
    },

    update(dt) {
      const l = this.list;
      for (let i = l.length - 1; i >= 0; i--) {
        const p = l[i];
        if (p.delay > 0) { p.delay -= dt; continue; }
        p.life -= dt;
        if (p.life <= 0) { l.splice(i, 1); continue; }
        p.vx += p.ax * dt;
        p.vy += (p.ay + p.grav) * dt;
        if (p.drag !== 1) {
          const d = Math.pow(p.drag, dt * 60);
          p.vx *= d; p.vy *= d;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
    },

    draw(ctx) {
      const l = this.list;
      for (let i = 0; i < l.length; i++) {
        const p = l[i];
        if (p.delay > 0) continue;
        const t = 1 - p.life / p.maxLife;
        let a = p.alpha * (p.type === 'smoke' ? (1 - t) * 0.5 : Math.min(1, (1 - t) * 1.6));
        if (p.flicker) a *= 0.55 + Math.abs(Math.sin((p.life * 22 + p.x) * p.flicker)) * 0.6;
        if (a <= 0.01) continue;
        const size = U.lerp(p.size, p.endSize, t);
        ctx.save();
        ctx.globalCompositeOperation = p.additive ? 'lighter' : 'source-over';
        ctx.globalAlpha = Math.min(1, a);
        ctx.fillStyle = p.endColor ? U.mix(p.endColor, p.color, 1 - t) : p.color;
        if (p.type === 'shard' || p.type === 'line') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot + Math.atan2(p.vy, p.vx));
          ctx.fillRect(-size * 2, -size * 0.4, size * 4, size * 0.8);
        } else if (p.type === 'ring') {
          ctx.strokeStyle = ctx.fillStyle;
          ctx.lineWidth = Math.max(0.6, size * 0.2);
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.5, size), 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.type === 'square') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-size / 2, -size / 2, size, size);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.4, size), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  };

  const FloatText = {
    list: [],
    add(x, y, text, opts) {
      opts = opts || {};
      this.list.push({
        x, y, text,
        vy: opts.vy == null ? -46 : opts.vy,
        life: opts.life || 0.9,
        maxLife: opts.life || 0.9,
        color: opts.color || '#f2e6cd',
        size: opts.size || 14,
        font: opts.font || 'bold',
        align: opts.align || 'center'
      });
      if (this.list.length > 40) this.list.shift();
    },
    clear() { this.list.length = 0; },
    update(dt) {
      for (let i = this.list.length - 1; i >= 0; i--) {
        const f = this.list[i];
        f.life -= dt;
        f.y += f.vy * dt;
        f.vy *= Math.pow(0.05, dt);
        if (f.life <= 0) this.list.splice(i, 1);
      }
    },
    draw(ctx) {
      for (const f of this.list) {
        const t = f.life / f.maxLife;
        const a = t > 0.75 ? (1 - t) / 0.25 : Math.min(1, t / 0.4);
        ctx.save();
        ctx.globalAlpha = U.clamp(a, 0, 1);
        ctx.font = `${f.font} ${f.size}px Georgia, serif`;
        ctx.textAlign = f.align;
        ctx.fillStyle = 'rgba(0,0,0,0.65)';
        ctx.fillText(f.text, f.x + 1, f.y + 1);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }
    }
  };
  const Screen = {
    fade: 0,
    fadeTarget: 0,
    fadeSpeed: 2.2,
    flash: 0,
    flashColor: '#ffffff',
    flashSpeed: 3.4,
    vignette: 0.5,
    letterbox: 0,
    letterboxTarget: 0,
    hitstop: 0,
    tint: null,
    tintAlpha: 0,

    reset() {
      this.fade = 0; this.fadeTarget = 0; this.flash = 0;
      this.letterbox = 0; this.letterboxTarget = 0;
      this.hitstop = 0; this.tint = null; this.tintAlpha = 0;
      this.vignette = 0.5;
    },
    setFade(v) { this.fade = v; this.fadeTarget = v; },
    to(v, speed) { this.fadeTarget = v; if (speed) this.fadeSpeed = speed; },
    hit(amount) { this.hitstop = Math.max(this.hitstop, amount || 0.045); },
    doFlash(color, alpha) {
      this.flash = alpha == null ? 0.5 : alpha;
      this.flashColor = color || '#ffffff';
    },
    setTint(color, alpha) { this.tint = color; this.tintAlpha = alpha; },

    update(dt) {
      if (this.fade !== this.fadeTarget) {
        const dir = Math.sign(this.fadeTarget - this.fade);
        this.fade += dir * this.fadeSpeed * dt;
        if ((dir > 0 && this.fade > this.fadeTarget) || (dir < 0 && this.fade < this.fadeTarget)) this.fade = this.fadeTarget;
      }
      this.flash = Math.max(0, this.flash - this.flashSpeed * dt);
      this.letterbox = U.damp(this.letterbox, this.letterboxTarget, 5, dt);
      if (this.hitstop > 0) this.hitstop = Math.max(0, this.hitstop - dt);
    },

    drawOverlay(ctx) {
      if (this.tint) {
        ctx.save();
        ctx.globalAlpha = this.tintAlpha;
        ctx.fillStyle = this.tint;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      if (this.vignette > 0) {
        const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.32, W / 2, H / 2, H * 0.92);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.65, `rgba(0,0,0,${this.vignette * 0.35})`);
        g.addColorStop(1, `rgba(0,0,0,${this.vignette})`);
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      if (this.letterbox > 0.002) {
        const bh = H * 0.12 * this.letterbox;
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, W, bh);
        ctx.fillRect(0, H - bh, W, bh);
      }
      if (this.flash > 0.002) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.flash);
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
      if (this.fade > 0.002) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, this.fade);
        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }
    },

    _paper: null,
    _paperCtx: null,
    _ensurePaper(ctx) {
      if (this._paper && this._paperCtx === ctx) return;
      const c = document.createElement('canvas');
      c.width = W; c.height = H;
      const g = c.getContext('2d');
      const img = g.createImageData(W, H);
      for (let i = 0; i < img.data.length; i += 4) {
        const n = 196 + Math.random() * 59;
        img.data[i] = n;
        img.data[i + 1] = n * 0.985;
        img.data[i + 2] = n * 0.94;
        img.data[i + 3] = 8 + Math.random() * 18;
      }
      g.putImageData(img, 0, 0);
      // fibres and pigment flecks
      g.globalAlpha = 0.10;
      for (let i = 0; i < 140; i++) {
        g.strokeStyle = i % 2 ? '#fffaf0' : '#6a5a46';
        g.lineWidth = Math.random() * 1.2;
        g.beginPath();
        const x = Math.random() * W, y = Math.random() * H;
        g.moveTo(x, y);
        g.quadraticCurveTo(x + Math.random() * 60 - 30, y + Math.random() * 30 - 15, x + Math.random() * 120 - 60, y + Math.random() * 50 - 25);
        g.stroke();
      }
      g.globalAlpha = 0.14;
      for (let i = 0; i < 220; i++) {
        g.fillStyle = Math.random() < 0.5 ? '#fff' : '#4a3a2a';
        g.beginPath();
        g.arc(Math.random() * W, Math.random() * H, Math.random() * 2.4, 0, Math.PI * 2);
        g.fill();
      }
      // pooled pigment at the corners, baked into the same overlay
      g.globalCompositeOperation = 'multiply';
      for (const [cx, cy, rx] of [[0, 0, 340], [W, 0, 340], [0, H, 340], [W, H, 340]]) {
        const rg = g.createRadialGradient(cx, cy, 2, cx, cy, rx);
        rg.addColorStop(0, 'rgba(92,76,70,0.18)');
        rg.addColorStop(1, 'rgba(92,76,70,0)');
        g.fillStyle = rg;
        g.fillRect(0, 0, W, H);
      }
      this._paper = c;
      this._paperCtx = ctx;
    },

    drawWatercolor(ctx, theme) {
      if (G.Gfx && G.Gfx.lowFx) return;
      this._ensurePaper(ctx);
      if (!this._paper) return;
      ctx.save();
      // single pre-baked paper/pigment layer — much cheaper than tiling a pattern
      ctx.globalCompositeOperation = 'soft-light';
      ctx.globalAlpha = 0.62;
      ctx.drawImage(this._paper, 0, 0, W, H);
      ctx.restore();
    },
    drawGrain(ctx) {
      if (!this._grain || this._grainCtx !== ctx) {
        const c = document.createElement('canvas');
        c.width = 128; c.height = 128;
        const g2 = c.getContext('2d');
        const img = g2.createImageData(128, 128);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = 120 + Math.random() * 80;
          img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
          img.data[i + 3] = 18;
        }
        g2.putImageData(img, 0, 0);
        this._grain = ctx.createPattern(c, 'repeat');
        this._grainCtx = ctx;
      }
      ctx.save();
      ctx.globalAlpha = 0.5;
      ctx.globalCompositeOperation = 'overlay';
      ctx.fillStyle = this._grain;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }
  };

  G.FX = { Camera, Particles, FloatText, Screen, W, H };
})(window.G);

