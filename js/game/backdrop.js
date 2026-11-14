/* Parallax backdrop painted procedurally for each dungeon. */
(function (G) {
  'use strict';
  const U = G.U, W = 960, H = 540;
  const TILE = 1400;

  function seededList(seed, n, fn) {
    const r = U.rng(seed);
    const out = [];
    for (let i = 0; i < n; i++) out.push(fn(r, i));
    return out;
  }

  const STARS = seededList(1337, 90, (r) => ({
    x: r(), y: r() * 0.72, s: 0.4 + r() * 1.3, ph: r() * 6.28
  }));

  function sky(ctx, theme) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, theme.sky[0]);
    g.addColorStop(0.62, U.mix(theme.sky[0], theme.sky[1], 0.55));
    g.addColorStop(1, theme.sky[1]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    const hg = ctx.createRadialGradient(W * 0.5, H * 0.72, 10, W * 0.5, H * 0.72, W * 0.62);
    hg.addColorStop(0, U.rgba(theme.accent, 0.10));
    hg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(0, 0, W, H);
  }

  function stars(ctx, time, alpha) {
    for (const s of STARS) {
      const a = alpha * (0.35 + Math.abs(Math.sin(time * 0.6 + s.ph)) * 0.65);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#dfe7f5';
      ctx.fillRect(s.x * W, s.y * H, s.s, s.s);
    }
    ctx.globalAlpha = 1;
  }

  const FAR = {
    throne(ctx, theme, ox, time) {
      ctx.fillStyle = theme.far;
      const boxes = [[60, 210], [150, 160], [210, 250], [330, 190], [400, 300], [520, 175],
        [610, 235], [700, 140], [790, 275], [900, 200], [1000, 300], [1090, 165], [1180, 240], [1280, 195]];
      for (const [x, h] of boxes) {
        ctx.fillRect(x - ox, H * 0.72 - h, 76, h + 40);
        ctx.beginPath();
        ctx.moveTo(x - ox, H * 0.72 - h);
        ctx.lineTo(x - ox + 38, H * 0.72 - h - 42);
        ctx.lineTo(x - ox + 76, H * 0.72 - h);
        ctx.fill();
      }
      const g = ctx.createLinearGradient(0, H * 0.62, 0, H * 0.82);
      g.addColorStop(0, 'rgba(226,112,63,0.20)');
      g.addColorStop(1, 'rgba(226,112,63,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.55, W, H * 0.3);
    },

    foundry(ctx, theme, ox, time) {
      ctx.fillStyle = theme.far;
      for (let i = 0; i < 9; i++) {
        const x = i * 165 + 40;
        const h = 150 + ((i * 71) % 130);
        ctx.fillRect(x - ox, H * 0.74 - h, 54, h + 30);
        ctx.fillRect(x - ox - 8, H * 0.74 - h - 14, 70, 14);
        if (i % 3 === 0) {
          ctx.fillRect(x - ox + 20, H * 0.74 - h - 70, 14, 58);
          const sg = ctx.createLinearGradient(0, H * 0.74 - h - 90, 0, H * 0.74 - h);
          sg.addColorStop(0, 'rgba(255,120,40,0)');
          sg.addColorStop(1, 'rgba(255,120,40,0.18)');
          ctx.fillStyle = sg;
          ctx.fillRect(x - ox + 14, H * 0.74 - h - 90, 26, 90);
          ctx.fillStyle = theme.far;
        }
      }
      for (let i = 0; i < 6; i++) {
        const x = i * 240;
        ctx.fillRect(x - ox, H * 0.5 + (i % 2) * 30, 190, 6);
      }
    },
    cistern(ctx, theme, ox, time) {
      ctx.fillStyle = theme.far;
      for (let i = 0; i < 5; i++) {
        const x = i * 290 - ox;
        ctx.beginPath();
        ctx.moveTo(x, H * 0.8);
        ctx.lineTo(x, H * 0.34);
        ctx.quadraticCurveTo(x + 145, H * 0.2, x + 290, H * 0.34);
        ctx.lineTo(x + 290, H * 0.8);
        ctx.lineTo(x + 240, H * 0.8);
        ctx.lineTo(x + 240, H * 0.4);
        ctx.quadraticCurveTo(x + 145, H * 0.3, x + 50, H * 0.4);
        ctx.lineTo(x + 50, H * 0.8);
        ctx.closePath();
        ctx.fill();
      }
      const g = ctx.createLinearGradient(0, H * 0.6, 0, H);
      g.addColorStop(0, 'rgba(104,198,216,0.14)');
      g.addColorStop(1, 'rgba(104,198,216,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.55, W, H * 0.45);
    },

    catacombs(ctx, theme, ox, time) {
      ctx.fillStyle = theme.far;
      for (let i = 0; i < 8; i++) {
        const x = i * 190 + 20;
        ctx.fillRect(x - ox, H * 0.28, 58, H * 0.55);
        ctx.beginPath();
        ctx.moveTo(x - ox - 10, H * 0.28);
        ctx.lineTo(x - ox + 29, H * 0.24);
        ctx.lineTo(x - ox + 68, H * 0.28);
        ctx.fill();
      }
      for (let i = 0; i < 12; i++) {
        const x = (i * 137 + 60) % TILE;
        const y = H * 0.5 + ((i * 53) % 90);
        const gl = 0.25 + Math.abs(Math.sin(time * 1.1 + i)) * 0.3;
        const g = ctx.createRadialGradient(x - ox, y, 1, x - ox, y, 26);
        g.addColorStop(0, `rgba(185,166,224,${gl})`);
        g.addColorStop(1, 'rgba(185,166,224,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(x - ox, y, 28, 0, Math.PI * 2);
        ctx.fill();
      }
    },

    cliffs(ctx, theme, ox, time) {
      const mg = ctx.createRadialGradient(W * 0.74, H * 0.19, 4, W * 0.74, H * 0.19, 120);
      mg.addColorStop(0, 'rgba(234,242,255,0.55)');
      mg.addColorStop(0.14, 'rgba(234,242,255,0.18)');
      mg.addColorStop(1, 'rgba(234,242,255,0)');
      ctx.fillStyle = mg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#e9effb';
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(W * 0.74, H * 0.19, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      ctx.fillStyle = theme.far;
      for (let layer = 0; layer < 2; layer++) {
        ctx.beginPath();
        ctx.moveTo(-50, H);
        for (let x = -50; x <= W + 150; x += 40) {
          const base = H * (0.52 + layer * 0.1);
          const y = base - Math.sin((x + ox * (layer + 1) * 0.3) * 0.006 + layer * 2) * 60
            - Math.sin((x + 220) * 0.021) * 22;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 150, H);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = U.mix(theme.far, theme.mid, 0.4);
      }
    },

    village(ctx, theme, ox, time) {
      // low sun
      const sx = 660, sy = 322;
      const halo = ctx.createRadialGradient(sx, sy, 8, sx, sy, 300);
      halo.addColorStop(0, 'rgba(255,196,120,0.30)');
      halo.addColorStop(0.25, 'rgba(255,160,90,0.13)');
      halo.addColorStop(1, 'rgba(255,150,80,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(sx - 320, sy - 320, 640, 640);
      ctx.fillStyle = 'rgba(255,214,160,0.55)';
      ctx.beginPath();
      ctx.arc(sx, sy, 46, 0, Math.PI * 2);
      ctx.fill();

      // far ridges, two layers with warm rims
      for (let layer = 0; layer < 2; layer++) {
        const base = H * (0.69 + layer * 0.055);
        ctx.fillStyle = layer === 0 ? '#3a2b3c' : '#2c2030';
        ctx.beginPath();
        ctx.moveTo(-60, H);
        for (let x = -60; x <= W + 80; x += 36) {
          const y = base - Math.sin((x + ox * (0.25 + layer * 0.2)) * 0.005 + layer * 2.4) * 40
            - Math.sin((x + 120) * 0.017) * 10;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W + 80, H);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = layer === 0 ? 'rgba(255,178,110,0.22)' : 'rgba(255,160,90,0.12)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        for (let x = -60; x <= W + 80; x += 36) {
          const y = base - Math.sin((x + ox * (0.25 + layer * 0.2)) * 0.005 + layer * 2.4) * 40
            - Math.sin((x + 120) * 0.017) * 10;
          if (x === -60) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // birds
      ctx.strokeStyle = 'rgba(20,14,20,0.5)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 5; i++) {
        const bx = 560 + i * 34 + Math.sin(time * 0.3 + i) * 20;
        const by = 190 + i * 9 + Math.cos(time * 0.5 + i) * 5;
        ctx.beginPath();
        ctx.moveTo(bx - 6, by);
        ctx.quadraticCurveTo(bx - 2, by - 4, bx, by);
        ctx.quadraticCurveTo(bx + 2, by - 4, bx + 6, by);
        ctx.stroke();
      }
    }
  };
  const MID = {
    throne(ctx, theme, ox, time) {
      ctx.fillStyle = theme.mid;
      for (let i = 0; i < 6; i++) {
        const x = i * 260 - ox;
        ctx.fillRect(x, 0, 46, H);
        ctx.fillStyle = U.mix(theme.mid, theme.edge, 0.3);
        ctx.fillRect(x - 10, H * 0.14, 66, 16);
        ctx.fillRect(x - 6, H * 0.78, 58, 14);
        ctx.fillStyle = theme.mid;
      }
      for (let i = 0; i < 4; i++) {
        const x = i * 340 + 110 - ox * 0.8;
        const g = ctx.createLinearGradient(x, H * 0.26, x, H * 0.62);
        g.addColorStop(0, U.rgba(theme.accent, 0.20));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, H * 0.62);
        ctx.lineTo(x, H * 0.36);
        ctx.quadraticCurveTo(x + 55, H * 0.24, x + 110, H * 0.36);
        ctx.lineTo(x + 110, H * 0.62);
        ctx.closePath();
        ctx.fill();
      }
    },

    foundry(ctx, theme, ox, time) {
      ctx.fillStyle = theme.mid;
      for (let i = 0; i < 5; i++) {
        const x = i * 320 - ox;
        ctx.fillRect(x, 0, 70, H);
        ctx.fillRect(x - 120, H * 0.3 + (i % 2) * 40, 320, 12);
        ctx.fillRect(x - 120, H * 0.56 + (i % 2) * 30, 320, 9);
        const gx = x + 35, gy = H * 0.44;
        const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, 70);
        g.addColorStop(0, 'rgba(255,140,50,0.32)');
        g.addColorStop(1, 'rgba(255,140,50,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(gx, gy, 72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = theme.mid;
      }
    },

    cistern(ctx, theme, ox, time) {
      ctx.fillStyle = theme.mid;
      for (let i = 0; i < 6; i++) {
        const x = i * 250 - ox;
        ctx.fillRect(x, 0, 34, H);
        ctx.fillRect(x + 100, 0, 22, H);
        ctx.strokeStyle = U.rgba(theme.edge, 0.7);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x + 60, 0);
        ctx.lineTo(x + 60 + Math.sin(time * 0.5 + i) * 6, H * 0.35);
        ctx.stroke();
      }
    },

    catacombs(ctx, theme, ox, time) {
      ctx.fillStyle = theme.mid;
      for (let i = 0; i < 7; i++) {
        const x = i * 220 - ox;
        ctx.fillRect(x, 0, 40, H);
        for (let j = 0; j < 3; j++) {
          const ny = H * 0.33 + j * 90;
          ctx.fillStyle = theme.near;
          ctx.fillRect(x + 40, ny, 140, 60);
          ctx.fillStyle = U.rgba(theme.edge, 0.9);
          for (let k = 0; k < 5; k++) {
            ctx.fillRect(x + 50 + k * 26, ny + 40, 16, 8);
            ctx.beginPath();
            ctx.arc(x + 58 + k * 26, ny + 40, 7, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = theme.mid;
        }
        ctx.strokeStyle = U.rgba('#0a0810', 0.8);
        ctx.lineWidth = 2;
        for (let j = 0; j < 3; j++) {
          ctx.beginPath();
          ctx.moveTo(x + 20 + j * 60, 0);
          ctx.quadraticCurveTo(x + 30 + j * 60 + Math.sin(time + j) * 10, H * 0.2, x + 26 + j * 60, H * 0.36);
          ctx.stroke();
        }
      }
    },

    cliffs(ctx, theme, ox, time) {
      ctx.fillStyle = theme.mid;
      for (let i = 0; i < 5; i++) {
        const x = i * 300 - ox;
        const h = 180 + (i * 57) % 140;
        ctx.beginPath();
        ctx.moveTo(x, H);
        ctx.lineTo(x + 26, H - h);
        ctx.lineTo(x + 70, H - h + 26);
        ctx.lineTo(x + 110, H);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(216,230,255,0.12)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(x + 26, H - h);
        ctx.lineTo(x + 70, H - h + 26);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(10,14,24,0.4)';
        ctx.lineWidth = 1;
        for (let j = 1; j < 4; j++) {
          const yy = H - h + 20 + j * 24;
          ctx.beginPath();
          ctx.moveTo(x + 8, yy);
          ctx.lineTo(x + 96, yy + 6);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = 'rgba(216,230,255,0.10)';
      ctx.lineWidth = 1.4;
      for (let i = 0; i < 7; i++) {
        const y = (i * 97 + time * 40) % H;
        const x = U.wrap(i * 173 - time * 120, W + 200) - 100;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 90, y - 4);
        ctx.stroke();
      }
    },

    village(ctx, theme, ox, time) {
      ctx.fillStyle = theme.mid;
      for (let i = 0; i < 5; i++) {
        const x = i * 230 - ox;
        const h = 70 + (i % 3) * 18;
        ctx.fillRect(x, H * 0.78 - h, 86, h);
        ctx.beginPath();
        ctx.moveTo(x - 10, H * 0.78 - h);
        ctx.lineTo(x + 43, H * 0.78 - h - 40);
        ctx.lineTo(x + 96, H * 0.78 - h);
        ctx.fill();
        ctx.fillStyle = `rgba(255,206,140,${0.4 + Math.sin(time * 0.8 + i) * 0.08})`;
        ctx.fillRect(x + 18, H * 0.78 - h + 26, 14, 16);
        ctx.fillRect(x + 52, H * 0.78 - h + 26, 14, 16);
        ctx.fillStyle = theme.mid;
      }
    }
  };
  const Backdrop = {
    drawBack(ctx, dungeon, cam, time) {
      const theme = dungeon.theme;
      sky(ctx, theme);
      if (dungeon.id === 'cliffs') stars(ctx, time, 0.7);
      if (dungeon.id === 'catacombs') stars(ctx, time, 0.15);

      const farFn = FAR[dungeon.id] || FAR.throne;
      const midFn = MID[dungeon.id] || MID.throne;

      ctx.save();
      const farOx = U.wrap(cam.x * 0.18, TILE);
      farFn(ctx, theme, farOx, time);
      ctx.translate(-TILE, 0);
      farFn(ctx, theme, farOx, time);
      ctx.translate(TILE * 2, 0);
      farFn(ctx, theme, farOx, time);
      ctx.restore();

      ctx.fillStyle = theme.fog;
      ctx.fillRect(0, H * 0.42, W, H * 0.4);

      ctx.save();
      const midOx = U.wrap(cam.x * 0.42, 1600);
      midFn(ctx, theme, midOx, time);
      ctx.translate(-1600, 0);
      midFn(ctx, theme, midOx, time);
      ctx.translate(3200, 0);
      midFn(ctx, theme, midOx, time);
      ctx.restore();

      const g = ctx.createLinearGradient(0, H * 0.6, 0, H);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, U.rgba(theme.near, 0.75));
      ctx.fillStyle = g;
      ctx.fillRect(0, H * 0.6, W, H * 0.4);
    },

    drawFront(ctx, dungeon, cam, time) {
      const ox = U.wrap(cam.x * 1.25, 2400);
      ctx.save();
      ctx.fillStyle = 'rgba(4,4,6,0.55)';
      for (let i = 0; i < 3; i++) {
        const x = i * 800 - ox;
        if (dungeon.id === 'cliffs') {
          ctx.beginPath();
          ctx.moveTo(x, H);
          ctx.lineTo(x + 40, H - 120);
          ctx.lineTo(x + 90, H);
          ctx.closePath();
          ctx.fill();
        } else if (dungeon.id === 'village') {
          // near meadow: soft dark foreground with tall silhouetted grass
          const mg = ctx.createLinearGradient(0, H - 150, 0, H);
          mg.addColorStop(0, 'rgba(7,11,7,0)');
          mg.addColorStop(0.55, 'rgba(7,11,7,0.55)');
          mg.addColorStop(1, 'rgba(7,11,7,0.95)');
          ctx.fillStyle = mg;
          ctx.fillRect(0, H - 150, W, 150);
          ctx.strokeStyle = 'rgba(28,40,26,0.95)';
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
          ctx.strokeStyle = 'rgba(74,96,58,0.30)';
          ctx.lineWidth = 1.2;
          for (let gx = 8; gx < W; gx += 31) {
            const base = H - 22 - Math.sin(gx * 0.011 + 1.3) * 10;
            const hh = 20 + ((gx * 13) % 30);
            ctx.beginPath();
            ctx.moveTo(gx, base + 8);
            ctx.lineTo(gx + 2 + Math.sin(time * 0.8 + gx) * 3, base - hh);
            ctx.stroke();
          }
          // warm fireflies / dust
          ctx.globalCompositeOperation = 'lighter';
          for (let i2 = 0; i2 < 10; i2++) {
            const fx = ((i2 * 137 + time * 14) % (W + 40)) - 20;
            const fy = H - 190 - ((i2 * 61 + time * 9) % 120);
            ctx.globalAlpha = 0.22 + Math.abs(Math.sin(time * 1.3 + i2)) * 0.3;
            ctx.fillStyle = '#ffd9a0';
            ctx.fillRect(fx, fy, 1.8, 1.8);
          }
        } else {
          ctx.fillRect(x, 0, 46, H * 0.35);
          ctx.fillRect(x, H * 0.75, 46, H * 0.25);
        }
      }
      ctx.restore();
    }
  };

  G.Backdrop = Backdrop;
})(window.G);
