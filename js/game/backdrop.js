/* Atmospheric layered backdrops, painted in soft silhouettes. */
(function (G) {
  'use strict';
  const U = G.U, W = 960, H = 540;

  function rngFor(seed) { return U.rng(seed >>> 0); }

  const STARS = (() => {
    const r = rngFor(1337);
    const out = [];
    for (let i = 0; i < 90; i++) {
      out.push({ x: r(), y: r() * 0.68, s: 0.4 + r() * 1.2, ph: r() * 6.28 });
    }
    return out;
  })();

  function paintSky(ctx, theme) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, theme.sky[0]);
    g.addColorStop(0.52, U.mix(theme.sky[0], theme.sky[1], 0.42));
    g.addColorStop(0.82, theme.sky[1]);
    g.addColorStop(1, U.mix(theme.sky[1], '#05060a', 0.35));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Watercolour glazes: broad, translucent pigment blooms rather than flat sky.
    const washes = [
      { x: 0.18, y: 0.22, rx: 0.42, ry: 0.3, a: 0.075, c: theme.accent },
      { x: 0.78, y: 0.18, rx: 0.38, ry: 0.28, a: 0.065, c: theme.sky[1] },
      { x: 0.56, y: 0.54, rx: 0.5, ry: 0.3, a: 0.05, c: theme.accent },
      { x: 0.28, y: 0.62, rx: 0.36, ry: 0.2, a: 0.045, c: theme.far },
      { x: 0.86, y: 0.62, rx: 0.3, ry: 0.22, a: 0.04, c: theme.mid }
    ];
    for (const wsh of washes) {
      const wg = ctx.createRadialGradient(W * wsh.x, H * wsh.y, 4, W * wsh.x, H * wsh.y, W * wsh.rx);
      wg.addColorStop(0, U.rgba(wsh.c, wsh.a));
      wg.addColorStop(0.55, U.rgba(wsh.c, wsh.a * 0.45));
      wg.addColorStop(1, U.rgba(wsh.c, 0));
      ctx.fillStyle = wg;
      ctx.fillRect(0, 0, W, H);
    }

    // Soft horizontal cloud washes.
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const cy = H * (0.2 + i * 0.15);
      const ch = H * (0.08 + i * 0.03);
      const cg = ctx.createLinearGradient(0, cy - ch, 0, cy + ch);
      cg.addColorStop(0, 'rgba(255,255,255,0)');
      cg.addColorStop(0.5, U.rgba(theme.accent, 0.035 + i * 0.012));
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-40, cy);
      for (let x = -40; x <= W + 60; x += 42) {
        ctx.lineTo(x, cy - Math.sin(x * 0.0065 + i * 2.1) * ch * 0.4 - Math.sin(x * 0.017 + i) * ch * 0.16);
      }
      ctx.lineTo(W + 60, cy + ch);
      ctx.lineTo(-40, cy + ch);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    const hg = ctx.createRadialGradient(W * 0.56, H * 0.78, 20, W * 0.56, H * 0.78, W * 0.72);
    hg.addColorStop(0, U.rgba(theme.accent, 0.13));
    hg.addColorStop(0.4, U.rgba(theme.accent, 0.045));
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, W, H);
  }

  const SKY_CACHE = {};
  function sky(ctx, theme, key) {
    const k = key || (theme.sky[0] + '|' + theme.sky[1] + '|' + theme.accent);
    let cache = SKY_CACHE[k];
    if (!cache) {
      cache = document.createElement('canvas');
      cache.width = W;
      cache.height = H;
      paintSky(cache.getContext('2d'), theme);
      SKY_CACHE[k] = cache;
    }
    ctx.drawImage(cache, 0, 0, W, H);
  }

  function stars(ctx, time, alpha) {
    ctx.save();
    for (const s of STARS) {
      const a = alpha * (0.3 + Math.abs(Math.sin(time * 0.5 + s.ph)) * 0.7);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#e9eefc';
      ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
    }
    ctx.restore();
  }

  function celestial(ctx, id, theme, time) {
    let x = 760, y = 132, r = 44, col = 'rgba(235,238,250,0.9)', halo = 'rgba(220,230,255,0.18)';
    if (id === 'village') { x = 660; y = 318; r = 52; col = 'rgba(255,224,178,0.88)'; halo = 'rgba(255,190,120,0.28)'; }
    else if (id === 'throne') { x = 500; y = 330; r = 60; col = 'rgba(240,170,120,0.5)'; halo = 'rgba(230,120,70,0.18)'; }
    else if (id === 'foundry') { x = 430; y = 352; r = 46; col = 'rgba(255,190,130,0.28)'; halo = 'rgba(240,140,70,0.16)'; }
    else if (id === 'catacombs') { x = 806; y = 108; r = 34; col = 'rgba(226,220,245,0.66)'; halo = 'rgba(190,175,240,0.14)'; }
    else if (id === 'cistern') { x = 812; y = 96; r = 30; col = 'rgba(210,245,250,0.4)'; halo = 'rgba(150,220,230,0.12)'; }

    const g = ctx.createRadialGradient(x, y, 4, x, y, r * 7);
    g.addColorStop(0, halo);
    g.addColorStop(0.28, U.rgba(theme.accent, 0.05));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = '#000';
    for (let i = -2; i <= 2; i++) {
      ctx.fillRect(x - r, y + i * r * 0.38, r * 2, 2);
    }
    ctx.restore();
  }
  /** A soft rolling ridge silhouette. */
  function ridge(ctx, base, amp, freq, phase, color, step) {
    step = step || 34;
    ctx.beginPath();
    ctx.moveTo(-40, H + 40);
    for (let x = -40; x <= W + 80; x += step) {
      const y = base - Math.sin(x * freq + phase) * amp - Math.sin(x * freq * 2.7 + phase * 1.9) * amp * 0.32;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W + 80, H + 40);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function ridgeRim(ctx, base, amp, freq, phase, color, alpha, step) {
    step = step || 34;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let x = -40; x <= W + 80; x += step) {
      const y = base - Math.sin(x * freq + phase) * amp - Math.sin(x * freq * 2.7 + phase * 1.9) * amp * 0.32;
      if (x === -40) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function fogBand(ctx, y, h, color) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.45, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, W, h);
  }

  function rays(ctx, color, time, count) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const x = 90 + i * 260 + Math.sin(time * 0.06 + i) * 30;
      const w = 80 + (i % 3) * 34;
      const g = ctx.createLinearGradient(x, 0, x + w * 0.6, H);
      g.addColorStop(0, U.rgba(color, 0.055));
      g.addColorStop(0.6, U.rgba(color, 0.022));
      g.addColorStop(1, U.rgba(color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, -20);
      ctx.lineTo(x + w, -20);
      ctx.lineTo(x + w * 1.6 + 120, H);
      ctx.lineTo(x + w * 0.7 + 80, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function driftingMotes(ctx, time, color, count, alpha) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < count; i++) {
      const x = ((i * 193 + time * (5 + (i % 4) * 3)) % (W + 80)) - 40;
      const y = ((i * 127 + Math.sin(time * 0.2 + i) * 40 + H) % H);
      ctx.globalAlpha = alpha * (0.4 + Math.abs(Math.sin(time * 0.7 + i * 1.7)) * 0.6);
      ctx.fillStyle = color;
      const s = 0.8 + (i % 3) * 0.5;
      ctx.fillRect(x, y, s, s);
    }
    ctx.restore();
  }

  function archShape(ctx, x, base, w, h, thickness, color, rim) {
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x, base - h + w / 2);
    ctx.arc(x + w / 2, base - h + w / 2, w / 2, Math.PI, 0, false);
    ctx.lineTo(x + w, base);
    ctx.lineTo(x + w - thickness, base);
    ctx.lineTo(x + w - thickness, base - h + w / 2);
    ctx.arc(x + w / 2, base - h + w / 2, w / 2 - thickness, 0, Math.PI, true);
    ctx.lineTo(x + thickness, base);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill('evenodd');
    if (rim) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.lineTo(x, base - h + w / 2);
      ctx.arc(x + w / 2, base - h + w / 2, w / 2, Math.PI, 0, false);
      ctx.stroke();
      ctx.restore();
    }
  }

  function column(ctx, x, base, w, h, color, rim, taper) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, base);
    ctx.lineTo(x + (taper || 0), base - h);
    ctx.lineTo(x + w - (taper || 0), base - h);
    ctx.lineTo(x + w, base);
    ctx.closePath();
    ctx.fill();
    if (rim) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = rim;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + (taper || 0), base - h);
      ctx.lineTo(x + w - (taper || 0), base - h);
      ctx.stroke();
      ctx.restore();
    }
  }
  function tiles(ctx, ox, period, fn) {
    const off = U.wrap(ox, period);
    for (let k = -1; k <= Math.ceil(W / period) + 1; k++) fn(k * period - off, k);
  }

  const FAR = {
    throne(ctx, theme, ox, time) {
      const base = H * 0.78;
      const g = ctx.createLinearGradient(0, H * 0.5, 0, base);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, U.rgba(theme.accent, 0.10));
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.5, W, base - H * 0.5);
      tiles(ctx, ox, 340, (x, k) => {
        const h = 150 + ((k * 37) % 110);
        ctx.fillStyle = theme.far;
        ctx.beginPath();
        ctx.moveTo(x, base);
        ctx.lineTo(x + 20, base - h);
        ctx.lineTo(x + 34, base - h + 16);
        ctx.lineTo(x + 50, base - h - 22);
        ctx.lineTo(x + 64, base - h + 8);
        ctx.lineTo(x + 92, base);
        ctx.closePath();
        ctx.fill();
        if (k % 2 === 0) {
          archShape(ctx, x + 104, base, 94, 120, 12, theme.far, U.rgba(theme.accent, 0.25));
        }
      });
      ctx.fillStyle = U.mix(theme.far, '#000000', 0.25);
      tiles(ctx, ox + 120, 220, (x) => {
        ctx.fillRect(x, base - 26, 130, 26);
        ctx.fillRect(x + 40, base - 42, 16, 42);
        ctx.fillRect(x + 92, base - 36, 12, 36);
      });
    },

    foundry(ctx, theme, ox, time) {
      const base = H * 0.8;
      tiles(ctx, ox, 260, (x, k) => {
        const h = 140 + ((k * 53) % 120);
        ctx.fillStyle = theme.far;
        ctx.fillRect(x + 40, base - h, 34, h);
        ctx.fillRect(x + 28, base - h - 10, 58, 12);
        ctx.fillRect(x - 30, base - h * 0.55, 170, 6);
        ctx.fillRect(x + 8, base - h * 0.55, 5, 40);
        ctx.fillRect(x + 96, base - h * 0.55, 5, 40);
        const gx = x + 57, gy = base - h * 0.35;
        const rg = ctx.createRadialGradient(gx, gy, 2, gx, gy, 54);
        rg.addColorStop(0, U.rgba(theme.accent, 0.3));
        rg.addColorStop(1, U.rgba(theme.accent, 0));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.arc(gx, gy, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(20,14,16,0.10)';
        for (let s = 0; s < 3; s++) {
          const sy = base - h - 30 - s * 40 - Math.sin(time * 0.3 + k + s) * 8;
          ctx.beginPath();
          ctx.ellipse(x + 57 + s * 12, sy, 26 + s * 8, 14 + s * 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.fillStyle = U.mix(theme.far, '#000', 0.2);
      ctx.fillRect(0, base - 18, W, 10);
    },

    cistern(ctx, theme, ox, time) {
      const base = H * 0.82;
      tiles(ctx, ox, 300, (x) => {
        archShape(ctx, x, base, 230, 260, 18, theme.far, U.rgba(theme.accent, 0.22));
        archShape(ctx, x + 58, base, 114, 300, 10, U.mix(theme.far, theme.mid, 0.5), null);
      });
      const g = ctx.createLinearGradient(0, base - 30, 0, H);
      g.addColorStop(0, U.rgba(theme.accent, 0.14));
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, base - 30, W, H - base + 30);
      ctx.strokeStyle = U.rgba(theme.glow, 0.10);
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i++) {
        const y = base - 22 + i * 18;
        ctx.beginPath();
        for (let x = 0; x <= W; x += 18) {
          const yy = y + Math.sin((x + time * 30 + i * 40) * 0.02) * 2.5;
          if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      }
    },

    catacombs(ctx, theme, ox, time) {
      const base = H * 0.84;
      tiles(ctx, ox, 280, (x, k) => {
        column(ctx, x, base, 46, 300 + (k % 3) * 26, theme.far, U.rgba(theme.accent, 0.16), 6);
        ctx.strokeStyle = U.rgba('#080610', 0.75);
        ctx.lineWidth = 1.6;
        for (let r = 0; r < 3; r++) {
          const rx = x + 60 + r * 46;
          ctx.beginPath();
          ctx.moveTo(rx, -10);
          ctx.quadraticCurveTo(rx + Math.sin(time * 0.4 + r + k) * 12, 120, rx + 4, 210 + (r % 2) * 60);
          ctx.stroke();
        }
        const cx = x + 150, cy = base - 120;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 36);
        g.addColorStop(0, U.rgba(theme.accent, 0.3));
        g.addColorStop(1, U.rgba(theme.accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(248,240,220,0.55)';
        ctx.fillRect(cx - 1.5, cy - 5 + Math.sin(time * 3 + k) * 1.5, 3, 7);
      });
    },

    cliffs(ctx, theme, ox, time) {
      ridge(ctx, H * 0.66, 62, 0.0032, ox * 0.0016, U.mix(theme.far, theme.mid, 0.25), 40);
      ridgeRim(ctx, H * 0.66, 62, 0.0032, ox * 0.0016, U.rgba(theme.accent, 0.22), 0.5, 40);
      fogBand(ctx, H * 0.55, 110, U.rgba(theme.accent, 0.05));
      ridge(ctx, H * 0.74, 48, 0.0045, ox * 0.0022 + 2, theme.far, 36);
      ridgeRim(ctx, H * 0.74, 48, 0.0045, ox * 0.0022 + 2, U.rgba(theme.accent, 0.18), 0.6, 36);
      tiles(ctx, ox, 420, (x, k) => {
        ctx.fillStyle = U.mix(theme.far, '#000', 0.25);
        const px = x + 140;
        const h = 40 + (k % 3) * 10;
        ctx.beginPath();
        ctx.moveTo(px, H * 0.74 + 6);
        ctx.lineTo(px + 10, H * 0.74 + 6 - h);
        ctx.lineTo(px + 20, H * 0.74 + 6);
        ctx.closePath();
        ctx.fill();
      });
    },

    village(ctx, theme, ox, time) {
      const sea = ctx.createLinearGradient(0, H * 0.7, 0, H * 0.82);
      sea.addColorStop(0, U.rgba(theme.accent, 0.10));
      sea.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sea;
      ctx.fillRect(0, H * 0.7, W, H * 0.2);
      ridge(ctx, H * 0.73, 34, 0.004, ox * 0.0016, U.mix(theme.far, theme.mid, 0.15), 40);
      ridgeRim(ctx, H * 0.73, 34, 0.004, ox * 0.0016, U.rgba(theme.accent, 0.18), 0.5, 40);
      fogBand(ctx, H * 0.6, 100, U.rgba(theme.accent, 0.06));
      ridge(ctx, H * 0.8, 22, 0.006, ox * 0.003 + 2, theme.far, 34);
      ctx.strokeStyle = 'rgba(30,20,30,0.35)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const bx = 520 + i * 30 + Math.sin(time * 0.3 + i) * 18;
        const by = 178 + i * 8 + Math.cos(time * 0.5 + i) * 4;
        ctx.beginPath();
        ctx.moveTo(bx - 5, by);
        ctx.quadraticCurveTo(bx - 2, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 2, by - 4, bx + 5, by);
        ctx.stroke();
      }
    }
  };
  const MID = {
    throne(ctx, theme, ox, time) {
      tiles(ctx, ox, 360, (x, k) => {
        column(ctx, x, H * 0.94, 40, 470, theme.mid, U.rgba(theme.accent, 0.20), 8);
        if (k % 2 === 0) {
          archShape(ctx, x + 70, H * 0.9, 230, 250, 16, U.mix(theme.mid, '#000', 0.25), U.rgba(theme.accent, 0.18));
        }
        const cx = x + 190, cy = 150 + (k % 3) * 20;
        ctx.strokeStyle = 'rgba(20,14,20,0.8)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx, 0);
        ctx.lineTo(cx, cy);
        ctx.stroke();
        const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 54);
        g.addColorStop(0, U.rgba(theme.accent, 0.26));
        g.addColorStop(1, U.rgba(theme.accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 54, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,232,196,0.75)';
        ctx.beginPath();
        ctx.arc(cx, cy, 3.5 + Math.sin(time * 2 + k) * 0.8, 0, Math.PI * 2);
        ctx.fill();
      });
    },

    foundry(ctx, theme, ox, time) {
      tiles(ctx, ox, 400, (x, k) => {
        ctx.fillStyle = theme.mid;
        ctx.fillRect(x, 0, 34, H);
        ctx.fillRect(x + 56, 0, 18, H);
        ctx.fillStyle = U.mix(theme.mid, '#000', 0.25);
        ctx.fillRect(x + 150, 0, 26, H);
        ctx.fillStyle = U.mix(theme.mid, '#000', 0.1);
        ctx.fillRect(x - 60, 200 + (k % 2) * 60, 320, 10);
        ctx.fillRect(x - 60, 340 + (k % 3) * 20, 320, 7);
        const vx = x + 96, vy = 250;
        const g = ctx.createLinearGradient(vx, vy, vx, vy + 120);
        g.addColorStop(0, U.mix(theme.mid, '#000', 0.1));
        g.addColorStop(1, U.mix(theme.mid, '#000', 0.5));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(vx + 20, vy + 60, 44, 62, 0, 0, Math.PI * 2);
        ctx.fill();
        const gl = ctx.createRadialGradient(vx + 20, vy + 60, 2, vx + 20, vy + 60, 60);
        gl.addColorStop(0, U.rgba(theme.accent, 0.32));
        gl.addColorStop(1, U.rgba(theme.accent, 0));
        ctx.fillStyle = gl;
        ctx.beginPath();
        ctx.arc(vx + 20, vy + 60, 60, 0, Math.PI * 2);
        ctx.fill();
      });
    },

    cistern(ctx, theme, ox, time) {
      tiles(ctx, ox, 420, (x, k) => {
        column(ctx, x, H * 0.98, 30, 420, theme.mid, U.rgba(theme.accent, 0.22), 4);
        column(ctx, x + 120, H * 0.98, 18, 380, U.mix(theme.mid, '#000', 0.2), null, 3);
        ctx.strokeStyle = U.rgba(theme.edge, 0.45);
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        const sway = Math.sin(time * 0.5 + k) * 6;
        ctx.moveTo(x + 60, 0);
        ctx.quadraticCurveTo(x + 60 + sway, 120, x + 56 + sway, 210);
        ctx.stroke();
        const lx = x + 56 + sway, ly = 214;
        const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, 46);
        g.addColorStop(0, U.rgba(theme.accent, 0.28));
        g.addColorStop(1, U.rgba(theme.accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, 46, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(215,248,252,0.7)';
        ctx.beginPath();
        ctx.ellipse(lx, ly, 3.5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    },

    catacombs(ctx, theme, ox, time) {
      tiles(ctx, ox, 340, (x, k) => {
        column(ctx, x, H * 0.98, 54, 430, theme.mid, U.rgba(theme.accent, 0.18), 6);
        for (let n = 0; n < 2; n++) {
          const ny = 250 + n * 110;
          ctx.fillStyle = U.mix(theme.mid, '#000', 0.4);
          ctx.fillRect(x + 54, ny, 96, 54);
          ctx.strokeStyle = U.rgba(theme.accent, 0.16);
          ctx.strokeRect(x + 54.5, ny + 0.5, 95, 53);
          for (let b = 0; b < 3; b++) {
            ctx.fillStyle = 'rgba(220,212,232,0.12)';
            ctx.fillRect(x + 66 + b * 26, ny + 34, 16, 4);
            ctx.beginPath();
            ctx.arc(x + 74 + b * 26, ny + 33, 4.5, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const cx = x + 210, cy = 220;
        const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 40);
        g.addColorStop(0, U.rgba(theme.accent, 0.25));
        g.addColorStop(1, U.rgba(theme.accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, 40, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(240,236,255,0.6)';
        ctx.fillRect(cx - 1.2, cy - 4 + Math.sin(time * 2.4 + k) * 1.4, 2.4, 6);
      });
    },

    cliffs(ctx, theme, ox, time) {
      tiles(ctx, ox, 520, (x, k) => {
        const h = 180 + (k % 3) * 40;
        ctx.fillStyle = theme.mid;
        ctx.beginPath();
        ctx.moveTo(x, H);
        ctx.lineTo(x + 30, H - h);
        ctx.lineTo(x + 70, H - h + 34);
        ctx.lineTo(x + 110, H);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = U.rgba(theme.accent, 0.16);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(x + 30, H - h);
        ctx.lineTo(x + 70, H - h + 34);
        ctx.stroke();
      });
      ctx.strokeStyle = U.rgba(theme.accent, 0.08);
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 6; i++) {
        const y = ((i * 83 + time * 26) % H);
        const x = U.wrap(i * 197 - time * 120, W + 260) - 130;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 50, y - 6, x + 110, y - 2);
        ctx.stroke();
      }
    },

    village(ctx, theme, ox, time) {
      tiles(ctx, ox, 300, (x, k) => {
        const w = 90 + (k % 3) * 16;
        const h = 54 + (k % 4) * 12;
        const bx = x + 40;
        ctx.fillStyle = theme.mid;
        ctx.beginPath();
        ctx.moveTo(bx, H * 0.8);
        ctx.lineTo(bx + w / 2, H * 0.8 - h);
        ctx.lineTo(bx + w, H * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.fillRect(bx, H * 0.8 - h * 0.35, w, h * 0.35);
        ctx.fillStyle = U.rgba(theme.accent, 0.35 + Math.sin(time * 0.9 + k) * 0.06);
        ctx.fillRect(bx + w * 0.28, H * 0.8 - h * 0.3, 12, 10);
        ctx.fillRect(bx + w * 0.6, H * 0.8 - h * 0.3, 10, 10);
        if (k % 2 === 1) {
          ctx.fillStyle = U.mix(theme.mid, '#000', 0.25);
          ctx.beginPath();
          ctx.arc(bx + w + 40, H * 0.8 - 52, 34, 0, Math.PI * 2);
          ctx.arc(bx + w + 18, H * 0.8 - 34, 22, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }
  };
  const Backdrop = {
    /** Cinematic prologue / interlude backdrop used when no world exists. */
    drawDream(ctx, time, theme) {
      const th = Object.assign({}, theme || {
        sky: ['#141726', '#3a3040'], far: '#222033', mid: '#2e2a3c', near: '#0b0a10',
        accent: '#c9a227', glow: '#ffe4b0', fog: 'rgba(180,160,210,0.07)'
      });
      th.far = U.mix(th.far, th.sky[1], 0.4);
      th.mid = U.mix(th.mid, '#05060a', 0.25);
      sky(ctx, th, 'dream');
      stars(ctx, time, 0.7);
      celestial(ctx, 'cliffs', th, time);
      rays(ctx, th.accent, time, 3);
      ridge(ctx, H * 0.72, 56, 0.0031, time * 0.006, th.far, 36);
      ridgeRim(ctx, H * 0.72, 56, 0.0031, time * 0.006, U.rgba(th.accent, 0.22), 0.5, 36);
      fogBand(ctx, H * 0.6, 140, th.fog);
      ridge(ctx, H * 0.82, 40, 0.0045, 1.7 + time * 0.004, th.mid, 30);
      ridgeRim(ctx, H * 0.82, 40, 0.0045, 1.7 + time * 0.004, U.rgba(th.accent, 0.15), 0.4, 30);
      fogBand(ctx, H * 0.74, 130, U.rgba(th.accent, 0.04));
      driftingMotes(ctx, time, th.accent, 26, 0.2);

      // The throne, far off, and the long road back.
      const hz = H * 0.82;
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = U.mix(th.near, '#000', 0.35);
      ctx.beginPath();
      ctx.moveTo(0, hz);
      for (let x = 0; x <= W; x += 30) {
        ctx.lineTo(x, hz - Math.sin(x * 0.009) * 6 - Math.sin(x * 0.021) * 3);
      }
      ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.4;
      ctx.fillStyle = U.rgba(th.accent, 0.4);
      ctx.beginPath();
      ctx.moveTo(W * 0.5 - 62, hz - 10);
      ctx.lineTo(W * 0.5 - 44, hz - 92);
      ctx.lineTo(W * 0.5 + 44, hz - 92);
      ctx.lineTo(W * 0.5 + 62, hz - 10);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.75;
      ctx.fillStyle = U.rgba(th.glow, 0.55);
      ctx.beginPath();
      ctx.arc(W * 0.5, hz - 108, 6 + Math.sin(time * 1.8) * 1.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // A crow on the near ridge, watching the road.
      if (G.Sprites) G.Sprites.draw(ctx, 'crow', 128, H - 28, 54, 54, { alpha: 0.72 });
      // Rift glow at the horizon.
      if (G.Sprites) G.Sprites.draw(ctx, 'rift', W * 0.5, hz - 30, 34, 62, { alpha: 0.22, composite: 'lighter' });

      const g = ctx.createLinearGradient(0, H * 0.66, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, U.rgba(th.near, 0.9));
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.66, W, H * 0.34);
    },

    drawVista(ctx, dungeon, cam, time) {
      if (!G.Sprites) return;
      if (G.Gfx && G.Gfx.lowFx) return;
      const id = dungeon.id;
      const th = dungeon.theme;
      if (!this._vista) {
        this._vista = {
          key: '', camX: -9999, time: -99,
          canvas: document.createElement('canvas')
        };
        this._vista.canvas.width = W;
        this._vista.canvas.height = H;
      }
      const v = this._vista;
      const key = id;
      const needs = v.key !== key || Math.abs(cam.x - v.camX) > 18;
      if (needs) {
        v.key = key;
        v.camX = cam.x;
        v.time = time;
        const vc = v.canvas.getContext('2d');
        vc.setTransform(1, 0, 0, 1, 0, 0);
        vc.clearRect(0, 0, W, H);
        this._paintVista(vc, dungeon, cam, time);
      }
      ctx.drawImage(v.canvas, 0, 0, W, H);
    },

    _paintVista(ctx, dungeon, cam, time) {
      const id = dungeon.id;
      const th = dungeon.theme;
      const layer = (name, par, w, h, alpha, feet) => {
        if (!G.Sprites.has(name)) return;
        const period = w * 0.82;
        const off = U.wrap(cam.x * par, period);
        for (let k = -1; k <= 1; k++) {
          const cx = W / 2 - off + k * period;
          if (cx < -w * 0.6 || cx > W + w * 0.6) continue;
          G.Sprites.draw(ctx, name, cx, H + feet, w, h, { alpha });
        }
      };

      if (id === 'cliffs' || id === 'village') {
        layer('landscape-mountains', 0.022, 2520, 790, 0.58, 42);
      } else if (id === 'throne' || id === 'catacombs') {
        layer('architecture-hall', 0.038, 2380, 1010, id === 'catacombs' ? 0.3 : 0.44, 82);
      } else if (id === 'foundry') {
        layer('architecture-ruins', 0.04, 2280, 820, 0.42, 78);
      } else if (id === 'cistern') {
        layer('architecture-hall', 0.032, 2420, 1050, 0.28, 92);
      }

      // A soft cloud-sea band anchors the vista and hides its lower edge.
      const cy = H * 0.63;
      const cg = ctx.createLinearGradient(0, cy - 50, 0, cy + 80);
      cg.addColorStop(0, 'rgba(220,214,205,0)');
      cg.addColorStop(0.45, U.rgba(th.accent, 0.055));
      cg.addColorStop(1, 'rgba(220,214,205,0)');
      ctx.fillStyle = cg;
      ctx.fillRect(0, cy - 50, W, 130);
      const gl = ctx.createRadialGradient(W * 0.5, H * 0.72, 30, W * 0.5, H * 0.72, W * 0.7);
      gl.addColorStop(0, U.rgba(th.accent, 0.045));
      gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl;
      ctx.fillRect(0, 0, W, H);
    },

    drawBack(ctx, dungeon, cam, time) {
      const base = dungeon.theme;
      const th = Object.assign({}, base);
      th.far = U.mix(base.far, base.sky[1], 0.38);
      th.mid = U.mix(base.mid, '#05060a', 0.22);
      const id = dungeon.id;
      sky(ctx, th, id);
      if (id === 'cliffs' || id === 'village' || id === 'catacombs') stars(ctx, time, id === 'village' ? 0.18 : id === 'catacombs' ? 0.3 : 0.65);
      celestial(ctx, id, th, time);
      this.drawVista(ctx, dungeon, cam, time);

      const farFn = FAR[id] || FAR.throne;
      const midFn = MID[id] || MID.throne;

      farFn(ctx, th, U.wrap(cam.x * 0.12, 2200), time);
      fogBand(ctx, H * 0.55, 150, th.fog);

      if (id === 'village' || id === 'throne' || id === 'cliffs') rays(ctx, th.accent, time, 3);

      midFn(ctx, th, U.wrap(cam.x * 0.3, 2200), time);
      fogBand(ctx, H * 0.62, 140, th.fog);

      driftingMotes(ctx, time, th.accent, 22, 0.16);

      // depth haze toward the ground
      const g = ctx.createLinearGradient(0, H * 0.66, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, U.rgba(th.near, 0.88));
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.66, W, H * 0.34);
    },

    drawFront(ctx, dungeon, cam, time) {
      const th = dungeon.theme;
      const id = dungeon.id;
      const ox = U.wrap(cam.x * 1.3, 1800);

      // soft foreground vignette
      const vg = ctx.createLinearGradient(0, H * 0.78, 0, H);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.42)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, H * 0.78, W, H * 0.22);

      ctx.save();
      if (id === 'village') {
        const mg = ctx.createLinearGradient(0, H - 150, 0, H);
        mg.addColorStop(0, 'rgba(7,9,7,0)');
        mg.addColorStop(0.55, 'rgba(7,9,7,0.5)');
        mg.addColorStop(1, 'rgba(7,9,7,0.94)');
        ctx.fillStyle = mg;
        ctx.fillRect(0, H - 150, W, 150);
        ctx.strokeStyle = 'rgba(30,42,28,0.95)';
        ctx.lineWidth = 2.4;
        for (let gx = 2; gx < W; gx += 9) {
          const base = H - 18 - Math.sin(gx * 0.011 + 1.3) * 10;
          const hh = 34 + ((gx * 29) % 58);
          const sway = Math.sin(time * 0.9 + gx * 0.05) * 6;
          ctx.beginPath();
          ctx.moveTo(gx, base + 10);
          ctx.quadraticCurveTo(gx + sway * 0.4, base - hh * 0.55, gx + sway + 3, base - hh);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(96,116,74,0.28)';
        ctx.lineWidth = 1.2;
        for (let gx = 8; gx < W; gx += 31) {
          const base = H - 22 - Math.sin(gx * 0.011 + 1.3) * 10;
          const hh = 20 + ((gx * 13) % 30);
          ctx.beginPath();
          ctx.moveTo(gx, base + 8);
          ctx.lineTo(gx + 2 + Math.sin(time * 0.8 + gx) * 3, base - hh);
          ctx.stroke();
        }
      } else if (id === 'cliffs') {
        ctx.fillStyle = 'rgba(5,8,14,0.92)';
        for (let i = 0; i < 4; i++) {
          const x = i * 520 - ox;
          ctx.beginPath();
          ctx.moveTo(x - 80, H);
          ctx.lineTo(x + 30, H - 150);
          ctx.lineTo(x + 90, H - 90);
          ctx.lineTo(x + 200, H);
          ctx.closePath();
          ctx.fill();
        }
        ctx.strokeStyle = 'rgba(24,34,48,0.9)';
        ctx.lineWidth = 2;
        for (let gx = 0; gx < W; gx += 11) {
          const hh = 16 + ((gx * 7) % 26);
          ctx.beginPath();
          ctx.moveTo(gx, H);
          ctx.quadraticCurveTo(gx + 4, H - hh * 0.5, gx + 8, H - hh);
          ctx.stroke();
        }
      } else if (id === 'cistern') {
        ctx.strokeStyle = 'rgba(4,10,12,0.85)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 9; i++) {
          const x = i * 140 - ox * 0.4;
          const hh = 60 + (i % 3) * 40;
          ctx.beginPath();
          ctx.moveTo(x, H);
          ctx.quadraticCurveTo(x + Math.sin(time * 0.6 + i) * 10, H - hh * 0.5, x + 4, H - hh);
          ctx.stroke();
        }
        // drips
        ctx.fillStyle = 'rgba(160,220,230,0.25)';
        for (let i = 0; i < 6; i++) {
          const x = ((i * 197 + time * 40) % (W + 40)) - 20;
          ctx.fillRect(x, H - 120 + ((time * 120 + i * 60) % 120), 1.5, 5);
        }
      } else if (id === 'catacombs') {
        ctx.strokeStyle = 'rgba(3,2,7,0.9)';
        ctx.lineWidth = 4;
        for (let i = 0; i < 7; i++) {
          const x = i * 150 - ox * 0.35;
          ctx.beginPath();
          ctx.moveTo(x, H);
          ctx.quadraticCurveTo(x + 10, H - 80, x + 2, H - 150);
          ctx.stroke();
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(x + 2, H - 120);
          ctx.quadraticCurveTo(x + 26, H - 150, x + 40, H - 170);
          ctx.stroke();
          ctx.lineWidth = 4;
        }
      } else {
        // broken foreground columns / pipes
        ctx.fillStyle = 'rgba(4,4,7,0.72)';
        for (let i = 0; i < 3; i++) {
          const x = i * 700 - ox;
          if (id === 'foundry') {
            ctx.fillRect(x, H - 260, 34, 260);
            ctx.fillRect(x + 18, H - 220, 120, 16);
          } else {
            ctx.fillRect(x, H - 300, 54, 300);
            ctx.fillRect(x - 10, H - 310, 74, 14);
          }
        }
      }
      ctx.restore();
    }
  };

  G.Backdrop = Backdrop;
})(window.G);
