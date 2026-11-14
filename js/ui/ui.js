/* Canvas UI: HUD, dialogue, farewell altar, menus, title, endings. */
(function (G) {
  'use strict';
  const U = G.U, W = 960, H = 540;

  const FONT_TITLE = 'Georgia, "Times New Roman", serif';
  const FONT_BODY = 'Georgia, "Times New Roman", serif';
  const FONT_MONO = 'ui-monospace, "SF Mono", Menlo, monospace';

  const UI = {};

  /* ---------------- drawing helpers ---------------- */

  UI.text = function (ctx, str, x, y, opts) {
    opts = opts || {};
    ctx.save();
    ctx.font = `${opts.weight || ''} ${opts.size || 14}px ${opts.font || FONT_BODY}`;
    ctx.textBaseline = opts.baseline || 'alphabetic';
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    const s = String(str);
    const spacing = opts.spacing || 0;
    const chars = s.split('');
    let total = 0;
    if (spacing) for (const c of chars) total += ctx.measureText(c).width + spacing;
    else total = ctx.measureText(s).width;
    if (spacing) total -= spacing;
    const align = opts.align || 'left';
    const sx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;

    if (!spacing) {
      if (opts.shadow) {
        ctx.fillStyle = opts.shadow;
        ctx.fillText(s, sx + 1.5, y + 1.5);
      }
      ctx.fillStyle = opts.color || '#e8dfcd';
      ctx.fillText(s, sx, y);
    } else {
      if (opts.shadow) {
        ctx.fillStyle = opts.shadow;
        let cx = sx + 1.5;
        for (const c of chars) { ctx.fillText(c, cx, y + 1.5); cx += ctx.measureText(c).width + spacing; }
      }
      ctx.fillStyle = opts.color || '#e8dfcd';
      let cx = sx;
      for (const c of chars) { ctx.fillText(c, cx, y); cx += ctx.measureText(c).width + spacing; }
    }
    ctx.restore();
  };

  UI.wrap = function (ctx, text, maxW, size, font) {
    ctx.save();
    ctx.font = `${size || 15}px ${font || FONT_BODY}`;
    const words = String(text).split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && line) {
        lines.push(line);
        line = w;
      } else line = test;
    }
    if (line) lines.push(line);
    ctx.restore();
    return lines;
  };

  UI.paragraph = function (ctx, text, x, y, maxW, opts) {
    opts = opts || {};
    const size = opts.size || 15;
    const lines = UI.wrap(ctx, text, maxW, size, opts.font);
    const lh = opts.lineHeight || size * 1.62;
    ctx.save();
    ctx.font = `${size}px ${opts.font || FONT_BODY}`;
    ctx.fillStyle = opts.color || '#d8cfbd';
    ctx.textAlign = 'left';
    lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lh));
    ctx.restore();
    return lines.length * lh;
  };

  UI.panel = function (ctx, x, y, w, h, opts) {
    opts = opts || {};
    ctx.save();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, opts.top || 'rgba(14,12,13,0.95)');
    g.addColorStop(1, opts.bottom || 'rgba(7,6,7,0.97)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = opts.border || 'rgba(201,162,39,0.24)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.strokeRect(x + 4.5, y + 4.5, w - 9, h - 9);
    ctx.restore();
  };

  UI.hline = function (ctx, x, y, w, alpha, color) {
    ctx.save();
    const g = ctx.createLinearGradient(x, y, x + w, y);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.5, U.rgba(color || '#c9a227', alpha == null ? 0.4 : alpha));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, 1);
    ctx.restore();
  };

  UI.glyph = function (ctx, x, y, r, label) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(8,7,7,0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(232,223,205,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    UI.text(ctx, label, x, y + 4, { size: 11, align: 'center', color: '#e8dfcd', font: FONT_MONO });
    ctx.restore();
  };

  UI.fullscreenFade = function (ctx, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  };
  /* ---------------- HUD ---------------- */

  UI.hud = {
    healthLag: 1,
    init() { this.healthLag = 1; },
    draw(ctx, world, game) {
      const p = world.player;
      const lvl = world.level;
      const hp = U.clamp(p.health / p.maxHealth, 0, 1);
      this.healthLag = U.damp(this.healthLag, hp, 4, 1 / 60);
      if (this.healthLag < hp) this.healthLag = hp;
      ctx.save();

      const tg = ctx.createLinearGradient(0, 0, 0, 122);
      tg.addColorStop(0, 'rgba(4,4,5,0.75)');
      tg.addColorStop(1, 'rgba(4,4,5,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(0, 0, W, 122);

      UI.text(ctx, world.mode === 'legacy' ? 'THE APPRENTICE' : 'THE OLD KNIGHT', 28, 23, {
        size: 10.5, spacing: 2.6, color: 'rgba(232,223,205,0.72)'
      });
      const bx = 28, by = 33, bw = 232, bh = 9;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = 'rgba(120,30,30,0.5)';
      ctx.fillRect(bx, by, bw * this.healthLag, bh);
      const hg = ctx.createLinearGradient(bx, by, bx, by + bh);
      hg.addColorStop(0, hp < 0.3 ? '#d05a4a' : '#e4d8bd');
      hg.addColorStop(0.55, hp < 0.3 ? '#a02a25' : '#b8a887');
      hg.addColorStop(1, hp < 0.3 ? '#631414' : '#8a7c5f');
      ctx.fillStyle = hg;
      ctx.fillRect(bx, by, bw * hp, bh);
      ctx.strokeStyle = 'rgba(232,223,205,0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      for (let i = 1; i < 5; i++) ctx.fillRect(bx + (bw / 5) * i, by, 1, bh);

      const sy = by + bh + 5;
      ctx.fillStyle = 'rgba(0,0,0,0.5)';
      ctx.fillRect(bx, sy, bw, 4);
      ctx.fillStyle = 'rgba(150,205,185,0.8)';
      ctx.fillRect(bx, sy, bw * U.clamp(p.stamina / p.maxStamina, 0, 1), 4);

      if (p.maxHeals > 0) {
        let hx = bx + 2;
        for (let i = 0; i < p.maxHeals; i++) {
          ctx.save();
          ctx.globalAlpha = i < p.heals ? 0.95 : 0.18;
          ctx.translate(hx, 52);
          G.Items.get('vial').icon(ctx, 18, world.time + i);
          ctx.restore();
          hx += 21;
        }
      }

      const relics = p.items.filter(id => id !== 'blade');
      let rx = 28;
      const ry = 74;
      for (const id of relics) {
        const it = G.Items.get(id);
        if (!it) continue;
        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.translate(rx, ry);
        it.icon(ctx, 18, world.time);
        ctx.restore();
        rx += 21;
        if (rx > 330) break;
      }
      if (relics.length) {
        UI.text(ctx, `${relics.length} BURDEN${relics.length === 1 ? '' : 'S'}`, rx + 8, ry + 13, {
          size: 8.5, spacing: 1.6, color: 'rgba(232,223,205,0.32)'
        });
      }

      UI.text(ctx, `${lvl.dungeon.numeral}  ·  ${lvl.dungeon.name.toUpperCase()}`, W - 28, 25, {
        size: 10.5, spacing: 2.2, align: 'right', color: 'rgba(232,223,205,0.68)'
      });
      UI.text(ctx, lvl.dungeon.epithet, W - 28, 42, {
        size: 10, align: 'right', color: 'rgba(232,223,205,0.3)'
      });
      if (p.maxHealth < 100) {
        UI.text(ctx, `AGE BEARS DOWN  ·  VIGOR ${p.maxHealth}`, W - 28, 58, {
          size: 8.5, spacing: 1.2, align: 'right', color: 'rgba(226,112,63,0.5)'
        });
      }

      if (game.showControls > 0) {
        const a = U.clamp(game.showControls, 0, 1) * 0.6;
        UI.text(ctx, 'A / D  MOVE      SPACE  JUMP      J  STRIKE      K  GUARD      L  DASH      H  DRAUGHT', W / 2, H - 14, {
          size: 9, spacing: 1.7, align: 'center', color: '#e8dfcd', font: FONT_MONO, alpha: a
        });
      }
      ctx.restore();
    }
  };

  UI.bossBar = {
    reveal: 0,
    draw(ctx, world) {
      if (!world.bossStarted) return;
      const b = world.boss;
      if (!b || b.dead) return;
      if (b.intro > 0) {
        const k = 1 - U.clamp(b.intro / 1.6, 0, 1);
        const a = k < 0.16 ? k / 0.16 : k > 0.78 ? (1 - k) / 0.22 : 1;
        ctx.save();
        ctx.globalAlpha = U.clamp(a, 0, 1);
        const g = ctx.createLinearGradient(0, H * 0.32, 0, H * 0.64);
        g.addColorStop(0, 'rgba(4,3,4,0)');
        g.addColorStop(0.4, 'rgba(4,3,4,0.85)');
        g.addColorStop(0.6, 'rgba(4,3,4,0.85)');
        g.addColorStop(1, 'rgba(4,3,4,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, H * 0.3, W, H * 0.36);
        UI.text(ctx, b.cfg.name.toUpperCase(), W / 2, H * 0.455, {
          size: 30, spacing: 6, align: 'center', color: '#f2e6cd', shadow: 'rgba(0,0,0,0.85)'
        });
        UI.text(ctx, b.cfg.epithet, W / 2, H * 0.455 + 26, {
          size: 12, spacing: 2.4, align: 'center', color: U.rgba(b.cfg.aura, 0.8)
        });
        ctx.restore();
        return;
      }
      this.reveal = Math.min(1, this.reveal + 0.02);
      const bw = 620, bh = 12, bx = (W - bw) / 2, by = H - 56;
      const hp = U.clamp(b.health / b.maxHealth, 0, 1);
      ctx.save();
      ctx.globalAlpha = this.reveal;
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4);
      const g = ctx.createLinearGradient(bx, by, bx, by + bh);
      g.addColorStop(0, b.cfg.aura);
      g.addColorStop(1, U.mix(b.cfg.color, '#000000', 0.42));
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw * hp, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      ctx.fillRect(bx, by, bw * hp, 2);
      ctx.strokeStyle = 'rgba(201,162,39,0.35)';
      ctx.lineWidth = 1;
      ctx.strokeRect(bx - 0.5, by - 0.5, bw + 1, bh + 1);
      const thresholds = b.maxPhases >= 3 ? [0.34, 0.68] : [0.5];
      ctx.fillStyle = 'rgba(10,9,9,0.9)';
      for (const t of thresholds) ctx.fillRect(bx + bw * t, by, 2, bh);
      UI.text(ctx, b.cfg.name.toUpperCase(), bx, by - 9, {
        size: 11, spacing: 2.4, color: 'rgba(242,230,205,0.92)'
      });
      UI.text(ctx, `PHASE ${U.roman(b.phase)}`, bx + bw, by - 9, {
        size: 10, spacing: 1.6, align: 'right', color: U.rgba(b.cfg.aura, 0.85)
      });
      ctx.restore();
    }
  };
  /* ---------------- cutscene / dialogue ---------------- */

  UI.Cutscene = class {
    constructor(pages, opts) {
      opts = opts || {};
      this.pages = pages || [];
      this.i = 0;
      this.revealed = 0;
      this.done = false;
      this.onDone = opts.onDone || null;
      this.time = 0;
      this.fadeIn = 0;
    }

    get page() { return this.pages[this.i] || {}; }

    update(dt) {
      this.time += dt;
      this.fadeIn = Math.min(1, this.fadeIn + dt * 2);
      const txt = this.page.text || '';
      this.revealed = Math.min(txt.length, this.revealed + dt * 42);
      if (G.Input.justPressed('confirm')) {
        if (txt && this.revealed < txt.length) {
          this.revealed = txt.length;
        } else if (this.i < this.pages.length - 1) {
          this.i++;
          this.revealed = 0;
          this.time = 0;
          G.Audio.sfx('ui', { volume: 0.7 });
        } else {
          this.done = true;
          G.Audio.sfx('confirm', { volume: 0.5 });
          if (this.onDone) this.onDone();
        }
      }
      return this.done;
    }

    draw(ctx) {
      const page = this.page;
      ctx.save();
      ctx.globalAlpha = this.fadeIn;
      if (page.title) {
        ctx.fillStyle = '#050405';
        ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(W / 2, H * 0.46, 20, W / 2, H * 0.46, 420);
        g.addColorStop(0, 'rgba(120,90,50,0.13)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        UI.hline(ctx, W / 2 - 240, H * 0.38, 480, 0.3);
        UI.text(ctx, page.title.toUpperCase(), W / 2, H * 0.46, {
          size: 34, spacing: 9, align: 'center', color: '#e4d8bd', shadow: 'rgba(0,0,0,0.8)'
        });
        UI.hline(ctx, W / 2 - 180, H * 0.5, 360, 0.22);
        if (page.sub) {
          UI.text(ctx, page.sub, W / 2, H * 0.545, {
            size: 12.5, spacing: 2.4, align: 'center', color: 'rgba(232,223,205,0.5)'
          });
        }
        UI.text(ctx, 'ENTER', W / 2, H - 42, {
          size: 9, spacing: 3, align: 'center', color: 'rgba(232,223,205,0.3)', font: FONT_MONO
        });
      } else {
        const g = ctx.createLinearGradient(0, H * 0.4, 0, H);
        g.addColorStop(0, 'rgba(3,3,4,0)');
        g.addColorStop(1, 'rgba(3,3,4,0.9)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        UI.panel(ctx, 96, H - 186, W - 192, 132, { top: 'rgba(10,9,10,0.9)', bottom: 'rgba(6,5,6,0.94)' });
        const txt = (page.text || '').slice(0, Math.floor(this.revealed));
        UI.paragraph(ctx, txt, 124, H - 142, W - 248, { size: 16.5, color: '#e2d8c6', lineHeight: 27 });
        UI.text(ctx, 'ENTER', W - 124, H - 72, {
          size: 9, spacing: 2.6, align: 'right', color: 'rgba(232,223,205,0.34)', font: FONT_MONO
        });
        const dots = this.pages.length;
        for (let i = 0; i < dots; i++) {
          ctx.fillStyle = i <= this.i ? 'rgba(201,162,39,0.6)' : 'rgba(232,223,205,0.15)';
          ctx.fillRect(W / 2 - (dots * 10) / 2 + i * 10, H - 62, 5, 1.5);
        }
      }
      ctx.restore();
    }
  };
  /* ---------------- the altar: what you leave ---------------- */

  UI.Farewell = class {
    constructor(opts) {
      this.items = opts.items || [];
      this.player = opts.player;
      this.omen = opts.omen || '';
      this.onChoose = opts.onChoose || function () {};
      this.index = 0;
      this.chosen = null;
      this.quoteTimer = 0;
      this.done = false;
      this.time = 0;
      this.delay = 0.3;
    }

    update(dt) {
      this.time += dt;
      if (this.delay > 0) { this.delay -= dt; return false; }
      if (this.chosen) {
        this.quoteTimer += dt;
        if (this.quoteTimer > 3.4) {
          this.done = true;
          this.onChoose(this.chosen.id);
        }
        return this.done;
      }
      const n = this.items.length;
      if (n === 0) { this.done = true; this.onChoose(null); return true; }
      if (G.Input.justPressed('left') || G.Input.justPressed('up')) {
        this.index = (this.index - 1 + n) % n;
        G.Audio.sfx('ui', { volume: 0.6 });
      }
      if (G.Input.justPressed('right') || G.Input.justPressed('down')) {
        this.index = (this.index + 1) % n;
        G.Audio.sfx('ui', { volume: 0.6 });
      }
      if (G.Input.justPressed('confirm')) {
        this.chosen = this.items[this.index];
        G.Audio.sfx('seal', { volume: 0.7 });
        G.FX.Screen.doFlash(this.chosen.color, 0.15);
      }
      return false;
    }

    draw(ctx) {
      const it = this.chosen || this.items[this.index];
      ctx.save();
      ctx.fillStyle = 'rgba(4,4,5,0.92)';
      ctx.fillRect(0, 0, W, H);
      if (it) {
        const g = ctx.createRadialGradient(W / 2, H * 0.5, 10, W / 2, H * 0.5, 560);
        g.addColorStop(0, U.rgba(it.color, 0.08));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      UI.text(ctx, 'WHAT YOU LEAVE', W / 2, 58, {
        size: 24, spacing: 7, align: 'center', color: '#e4d8bd'
      });
      UI.hline(ctx, W / 2 - 300, 74, 600, 0.28);
      UI.text(ctx, 'The road home is long, and your shoulders are not what they were.', W / 2, 96, {
        size: 12, align: 'center', color: 'rgba(232,223,205,0.42)'
      });

      const lx = 68, ly = 126, lw = 372;
      this.items.forEach((item, i) => {
        const sel = i === this.index;
        const y = ly + i * 45;
        if (sel) {
          ctx.save();
          const sg = ctx.createLinearGradient(lx, y, lx + lw, y);
          sg.addColorStop(0, U.rgba(item.color, 0.18));
          sg.addColorStop(1, U.rgba(item.color, 0.02));
          ctx.fillStyle = sg;
          ctx.fillRect(lx, y, lw, 40);
          ctx.fillStyle = U.rgba(item.color, 0.7);
          ctx.fillRect(lx, y, 2, 40);
          ctx.strokeStyle = U.rgba(item.color, 0.25);
          ctx.strokeRect(lx + 0.5, y + 0.5, lw - 1, 39);
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = sel ? 1 : 0.55;
        ctx.translate(lx + 24, y + 20);
        item.icon(ctx, 32, this.time);
        ctx.restore();
        UI.text(ctx, item.name, lx + 48, y + 18, {
          size: 13.5, color: sel ? '#f2e6cd' : 'rgba(232,223,205,0.7)'
        });
        UI.text(ctx, item.kind + ' · ' + item.stat, lx + 48, y + 33, {
          size: 9.5, color: sel ? U.rgba(item.color, 0.9) : 'rgba(232,223,205,0.35)'
        });
      });

      if (it) {
        const dx = 476, dw = 408;
        UI.panel(ctx, dx, 126, dw, 312, { border: U.rgba(it.color, 0.25) });
        UI.text(ctx, it.name, dx + 22, 158, { size: 18, color: '#f2e6cd' });
        UI.text(ctx, it.kind.toUpperCase() + '  ·  ' + it.stat, dx + 22, 177, {
          size: 9, spacing: 1.6, color: U.rgba(it.color, 0.85)
        });
        UI.paragraph(ctx, it.short, dx + 22, 202, dw - 44, { size: 12.5, color: 'rgba(232,223,205,0.6)', lineHeight: 20 });
        UI.hline(ctx, dx + 22, 254, dw - 44, 0.16);
        UI.text(ctx, 'IF LEFT BEHIND', dx + 22, 274, {
          size: 9, spacing: 2, color: 'rgba(226,112,63,0.7)'
        });
        UI.paragraph(ctx, it.wound, dx + 22, 292, dw - 44, { size: 12, color: 'rgba(226,150,120,0.82)', lineHeight: 18 });
        UI.text(ctx, 'WHY', dx + 22, 350, { size: 9, spacing: 2, color: 'rgba(232,223,205,0.4)' });
        UI.paragraph(ctx, it.leaveWhy, dx + 22, 368, dw - 44, { size: 11.5, color: 'rgba(232,223,205,0.5)', lineHeight: 17 });
      }

      UI.hline(ctx, 68, 456, W - 136, 0.18);
      UI.text(ctx, 'THE ROAD AHEAD', 68, 478, { size: 9, spacing: 2.4, color: 'rgba(232,223,205,0.35)' });
      UI.text(ctx, this.omen, 68, 498, { size: 12.5, color: 'rgba(232,223,205,0.65)' });
      UI.text(ctx, '◀ ▶  CHOOSE          ENTER  LEAVE IT BEHIND', W - 68, 498, {
        size: 9, spacing: 2, align: 'right', color: 'rgba(201,162,39,0.75)', font: FONT_MONO
      });

      if (this.chosen) {
        const a = U.clamp(this.quoteTimer * 2, 0, 1) * U.clamp((3.4 - this.quoteTimer) * 2, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(3,3,4,0.88)';
        ctx.fillRect(0, 0, W, H);
        UI.text(ctx, this.chosen.name.toUpperCase(), W / 2, H * 0.4, {
          size: 15, spacing: 4, align: 'center', color: this.chosen.color
        });
        UI.text(ctx, this.chosen.leave, W / 2, H * 0.48, {
          size: 20, align: 'center', color: '#e4d8bd'
        });
        UI.text(ctx, 'You set it down, and do not look back.', W / 2, H * 0.56, {
          size: 12, align: 'center', color: 'rgba(232,223,205,0.45)'
        });
        ctx.restore();
      }
      ctx.restore();
    }
  };
  /* ---------------- pause ---------------- */

  UI.Pause = class {
    constructor(opts) {
      this.player = opts.player;
      this.world = opts.world;
      this.index = 0;
      this.options = ['RESUME', 'RETURN TO TITLE'];
      this.time = 0;
      this.detail = 0;
    }

    update(dt) {
      this.time += dt;
      if (G.Input.justPressed('up') || G.Input.justPressed('left')) {
        this.index = (this.index - 1 + this.options.length) % this.options.length;
        G.Audio.sfx('ui');
      }
      if (G.Input.justPressed('down') || G.Input.justPressed('right')) {
        this.index = (this.index + 1) % this.options.length;
        G.Audio.sfx('ui');
      }
      if (G.Input.justPressed('attack')) {
        this.detail = (this.detail + 1) % Math.max(1, this.player.items.length);
        G.Audio.sfx('ui');
      }
      if (G.Input.justPressed('pause') || G.Input.justPressed('cancel')) return 'resume';
      if (G.Input.justPressed('confirm')) {
        G.Audio.sfx('confirm', { volume: 0.6 });
        return this.index === 0 ? 'resume' : 'title';
      }
      return null;
    }

    draw(ctx) {
      ctx.save();
      ctx.fillStyle = 'rgba(4,4,5,0.86)';
      ctx.fillRect(0, 0, W, H);
      UI.text(ctx, 'REST A MOMENT', 68, 62, { size: 22, spacing: 5, color: '#e4d8bd' });
      UI.hline(ctx, 68, 76, W - 136, 0.24);
      UI.text(ctx, 'The road does not get shorter while you sit.', 68, 96, {
        size: 11.5, color: 'rgba(232,223,205,0.4)'
      });

      // inventory
      const items = G.Items.ordered(this.player.items);
      items.forEach((it, i) => {
        const y = 130 + i * 50;
        const sel = i === this.detail;
        ctx.save();
        if (sel) {
          ctx.fillStyle = U.rgba(it.color, 0.10);
          ctx.fillRect(64, y - 6, 420, 44);
          ctx.fillStyle = U.rgba(it.color, 0.55);
          ctx.fillRect(64, y - 6, 2, 44);
        }
        ctx.globalAlpha = sel ? 1 : 0.68;
        ctx.translate(88, y + 16);
        it.icon(ctx, 32, this.time);
        ctx.restore();
        UI.text(ctx, it.name, 116, y + 14, { size: 13, color: sel ? '#f2e6cd' : 'rgba(232,223,205,0.7)' });
        UI.text(ctx, it.kind + ' · ' + it.stat, 116, y + 30, {
          size: 9.5, color: sel ? U.rgba(it.color, 0.9) : 'rgba(232,223,205,0.3)'
        });
      });

      // details
      const cur = items[this.detail] || items[0];
      if (cur) {
        UI.panel(ctx, 512, 124, 380, 220, { border: U.rgba(cur.color, 0.2) });
        UI.text(ctx, cur.name, 536, 156, { size: 17, color: '#f2e6cd' });
        UI.text(ctx, cur.effect, 536, 178, { size: 11, color: U.rgba(cur.color, 0.85) });
        UI.paragraph(ctx, cur.short, 536, 204, 332, { size: 12, color: 'rgba(232,223,205,0.55)', lineHeight: 19 });
        UI.text(ctx, 'A / J — next relic', 536, 320, {
          size: 9, spacing: 1.4, color: 'rgba(232,223,205,0.3)', font: FONT_MONO
        });
      }

      // vital summary
      const p = this.player;
      const lvl = this.world.level;
      UI.text(ctx, `VIGOR ${p.maxHealth}   ·   ATK ${p.damage[0]} / ${p.damage[1]} / ${p.damage[2]}   ·   DRAUGHTS ${p.heals}/${p.maxHeals}`, 512, 380, {
        size: 9.5, spacing: 1.2, color: 'rgba(232,223,205,0.42)', font: FONT_MONO
      });
      UI.text(ctx, `${lvl.dungeon.numeral} · ${lvl.dungeon.name}`, 512, 400, {
        size: 10, color: 'rgba(232,223,205,0.35)'
      });

      // options
      UI.text(ctx, 'A/D MOVE   SPACE JUMP   J STRIKE   K GUARD   L DASH   H DRAUGHT   E INTERACT', 68, 440, {
        size: 8.5, spacing: 0.8, color: 'rgba(232,223,205,0.28)', font: FONT_MONO
      });
      this.options.forEach((o, i) => {
        const sel = i === this.index;
        const y = 466 + i * 0;
        const x = 68 + i * 240;
        UI.text(ctx, (sel ? '▸ ' : '  ') + o, x, 490, {
          size: 12, spacing: 2, color: sel ? '#e4d8bd' : 'rgba(232,223,205,0.35)'
        });
      });
      UI.text(ctx, 'M — MUTE', W - 68, 490, {
        size: 9, spacing: 1.6, align: 'right', color: 'rgba(232,223,205,0.3)', font: FONT_MONO
      });
      ctx.restore();
    }
  };

  /* ---------------- death ---------------- */

  UI.death = {
    t: 0,
    reset() { this.t = 0; },
    update(dt) {
      this.t += dt;
      if (this.t > 0.5 && (G.Input.justPressed('confirm') || G.Input.justPressed('jump') || G.Input.justPressed('attack'))) return 'respawn';
      return null;
    },
    draw(ctx) {
      ctx.save();
      const a = U.clamp(this.t * 1.4, 0, 1);
      ctx.fillStyle = `rgba(4,3,3,${0.55 * a})`;
      ctx.fillRect(0, 0, W, H);
      UI.text(ctx, 'YOU FALL', W / 2, H * 0.46, {
        size: 34, spacing: 12, align: 'center', color: `rgba(190,80,60,${a})`, shadow: 'rgba(0,0,0,0.8)'
      });
      UI.text(ctx, 'The crow will wait. It is patient.', W / 2, H * 0.52, {
        size: 12, align: 'center', color: `rgba(232,223,205,${0.5 * a})`
      });
      if (this.t > 0.5) {
        const pulse = 0.4 + Math.sin(this.t * 4) * 0.2;
        UI.text(ctx, 'ENTER — RISE AT THE LAST FLAME', W / 2, H * 0.62, {
          size: 10, spacing: 2.6, align: 'center', color: `rgba(201,162,39,${pulse + 0.35})`, font: FONT_MONO
        });
      }
      ctx.restore();
    }
  };
  /* ---------------- ending ---------------- */

  UI.Ending = class {
    constructor(opts) {
      this.title = opts.title || 'THE ROAD HOME';
      this.lines = opts.lines || [];
      this.stats = opts.stats || [];
      this.mode = opts.mode || 'first';
      this.index = 0;
      this.reveal = 0;
      this.time = 0;
      this.phase = 'lines';
      this.choice = 0;
      this.options = this.mode === 'first'
        ? [{ id: 'ngplus', label: 'BEGIN NEW GAME +' }, { id: 'title', label: 'RETURN TO TITLE' }]
        : [{ id: 'title', label: 'RETURN TO TITLE' }];
    }

    update(dt) {
      this.time += dt;
      if (this.phase === 'lines') {
        const line = this.lines[this.index] || '';
        this.reveal = Math.min(line.length, this.reveal + dt * 34);
        if (G.Input.justPressed('confirm')) {
          if (this.reveal < line.length) this.reveal = line.length;
          else if (this.index < this.lines.length - 1) {
            this.index++;
            this.reveal = 0;
            G.Audio.sfx('ui');
          } else {
            this.phase = 'choice';
            G.Audio.sfx('confirm', { volume: 0.6 });
          }
        }
        return null;
      }
      if (this.options.length > 1) {
        if (G.Input.justPressed('up') || G.Input.justPressed('left')) {
          this.choice = (this.choice - 1 + this.options.length) % this.options.length;
          G.Audio.sfx('ui');
        }
        if (G.Input.justPressed('down') || G.Input.justPressed('right')) {
          this.choice = (this.choice + 1) % this.options.length;
          G.Audio.sfx('ui');
        }
      }
      if (G.Input.justPressed('confirm')) {
        G.Audio.sfx('confirm');
        return this.options[this.choice].id;
      }
      return null;
    }

    draw(ctx) {
      ctx.save();
      const glow = ctx.createLinearGradient(0, H * 0.2, 0, H);
      glow.addColorStop(0, 'rgba(3,3,4,0.86)');
      glow.addColorStop(0.5, 'rgba(3,3,4,0.66)');
      glow.addColorStop(1, 'rgba(3,3,4,0.9)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, H);
      const vg = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, H * 0.95);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);
      const dg = ctx.createLinearGradient(0, H * 0.2, 0, H * 0.5);
      dg.addColorStop(0, 'rgba(150,100,70,0.10)');
      dg.addColorStop(1, 'rgba(150,100,70,0)');
      ctx.fillStyle = dg;
      ctx.fillRect(0, 0, W, H);

      UI.text(ctx, this.title.toUpperCase(), W / 2, 86, {
        size: 22, spacing: 8, align: 'center', color: '#e4d8bd'
      });
      UI.hline(ctx, W / 2 - 280, 102, 560, 0.25);

      if (this.phase === 'lines') {
        const line = (this.lines[this.index] || '').slice(0, Math.floor(this.reveal));
        UI.paragraph(ctx, line, W / 2 - 330, 200, 660, {
          size: 17, color: '#e0d6c4', lineHeight: 30
        });
        UI.text(ctx, 'ENTER', W / 2, H - 56, {
          size: 9, spacing: 3, align: 'center', color: 'rgba(232,223,205,0.3)', font: FONT_MONO
        });
        for (let i = 0; i < this.lines.length; i++) {
          ctx.fillStyle = i <= this.index ? 'rgba(201,162,39,0.55)' : 'rgba(232,223,205,0.12)';
          ctx.fillRect(W / 2 - this.lines.length * 5 + i * 10, H - 34, 4, 1.5);
        }
      } else {
        ctx.save();
        ctx.globalAlpha = 0.55;
        this.lines.slice(-2).forEach((ln, i) => {
          UI.paragraph(ctx, ln, W / 2 - 330, 156 + i * 52, 660, {
            size: 12.5, color: 'rgba(232,223,205,0.4)', lineHeight: 23
          });
        });
        ctx.restore();
        UI.hline(ctx, W / 2 - 300, 282, 600, 0.18);
        this.stats.forEach((s, i) => {
          UI.text(ctx, s, W / 2, 322 + i * 22, {
            size: 10.5, spacing: 1.4, align: 'center', color: 'rgba(232,223,205,0.45)', font: FONT_MONO
          });
        });
        this.options.forEach((o, i) => {
          const sel = i === this.choice;
          const y = 420 + i * 30;
          UI.text(ctx, (sel ? '▸  ' : '   ') + o.label, W / 2, y, {
            size: 12, spacing: 2.4, align: 'center', color: sel ? '#e4d8bd' : 'rgba(232,223,205,0.35)'
          });
        });
      }
      ctx.restore();
    }
  };
  /* ---------------- title ---------------- */

  UI.title = {
    time: 0,
    index: 0,
    help: false,
    feathers: null,

    options(game) {
      const opts = [{ id: 'new', label: 'BEGIN A NEW JOURNEY', sub: 'five dungeons, walked backwards' }];
      if (game.hasSave) {
        opts.push({ id: 'continue', label: 'CONTINUE', sub: game.saveInfo || '' });
      }
      opts.push({
        id: 'ngplus',
        label: 'NEW GAME +',
        sub: game.ngPlusUnlocked ? 'the apprentice follows' : 'complete the journey once',
        disabled: !game.ngPlusUnlocked
      });
      opts.push({ id: 'help', label: 'HOW TO PLAY', sub: 'controls & burdens' });
      opts.push({ id: 'sound', label: 'SOUND: ' + (G.Audio.muted ? 'OFF' : 'ON'), sub: '' });
      return opts;
    },

    update(dt, game) {
      this.time += dt;
      if (!this.feathers) {
        this.feathers = [];
        for (let i = 0; i < 12; i++) {
          this.feathers.push({
            x: Math.random() * W, y: Math.random() * H,
            vy: 10 + Math.random() * 22, sway: Math.random() * 6.28,
            s: 0.4 + Math.random() * 0.7, a: 0.12 + Math.random() * 0.22
          });
        }
      }
      for (const f of this.feathers) {
        f.y += f.vy * dt;
        f.sway += dt * 1.4;
        if (f.y > H + 20) { f.y = -20; f.x = Math.random() * W; }
      }

      if (this.help) {
        if (G.Input.justPressed('cancel') || G.Input.justPressed('confirm') || G.Input.justPressed('pause')) {
          this.help = false;
          G.Audio.sfx('ui');
        }
        return null;
      }

      const opts = this.options(game);
      if (this.index >= opts.length) this.index = 0;
      if (G.Input.justPressed('up')) {
        this.index = (this.index - 1 + opts.length) % opts.length;
        G.Audio.sfx('ui');
      }
      if (G.Input.justPressed('down')) {
        this.index = (this.index + 1) % opts.length;
        G.Audio.sfx('ui');
      }
      const p = G.Input.pointer;
      let clicked = null;
      opts.forEach((o, i) => {
        const y = 330 + i * 40;
        if (p.x > W / 2 - 220 && p.x < W / 2 + 220 && p.y > y - 25 && p.y < y + 10) {
          this.index = i;
          if (p.pressed) clicked = o;
        }
      });
      if (clicked) {
        if (clicked.disabled) { G.Audio.sfx('ui', { pitch: 0.6 }); return null; }
        if (clicked.id === 'help') { this.help = true; return null; }
        if (clicked.id === 'sound') { G.Audio.toggleMute(); return null; }
        G.Audio.sfx('confirm', { volume: 0.7 });
        return clicked.id;
      }
      if (G.Input.justPressed('confirm')) {
        const o = opts[this.index];
        if (o.disabled) { G.Audio.sfx('ui', { pitch: 0.6 }); return null; }
        if (o.id === 'help') { this.help = true; G.Audio.sfx('ui'); return null; }
        if (o.id === 'sound') { G.Audio.toggleMute(); G.Audio.sfx('ui'); return null; }
        G.Audio.sfx('confirm', { volume: 0.7 });
        return o.id;
      }
      return null;
    },
    draw(ctx, game) {
      const t = this.time;

      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#070a12');
      sky.addColorStop(0.5, '#12141f');
      sky.addColorStop(0.8, '#2a2028');
      sky.addColorStop(1, '#493126');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, H);

      for (let i = 0; i < 70; i++) {
        const x = (i * 137.5) % W;
        const y = ((i * 71.3) % (H * 0.6));
        const tw = 0.3 + Math.abs(Math.sin(t * 0.7 + i)) * 0.7;
        ctx.fillStyle = `rgba(223,231,245,${0.16 * tw})`;
        ctx.fillRect(x, y, 1.3, 1.3);
      }

      const mx = 812, my = 116, mr = 40;
      const halo = ctx.createRadialGradient(mx, my, 6, mx, my, 170);
      halo.addColorStop(0, 'rgba(232,223,205,0.20)');
      halo.addColorStop(0.2, 'rgba(232,223,205,0.06)');
      halo.addColorStop(1, 'rgba(232,223,205,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(mx - 200, my - 200, 400, 400);
      ctx.fillStyle = '#d9d2be';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180,172,152,0.35)';
      ctx.beginPath();
      ctx.arc(mx - 12, my - 9, 9, 0, Math.PI * 2);
      ctx.arc(mx + 10, my + 10, 13, 0, Math.PI * 2);
      ctx.arc(mx + 18, my - 15, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0d1018';
      ctx.beginPath();
      ctx.moveTo(-20, H);
      for (let x = -20; x <= W + 40; x += 40) {
        ctx.lineTo(x, 330 - Math.sin(x * 0.004) * 60 - Math.sin(x * 0.013) * 22);
      }
      ctx.lineTo(W + 40, H);
      ctx.closePath();
      ctx.fill();

      const gx = 214, gy = 352;
      ctx.fillStyle = 'rgba(9,9,12,0.95)';
      ctx.fillRect(gx - 52, gy - 108, 9, 108);
      ctx.fillRect(gx + 43, gy - 108, 9, 108);
      ctx.fillRect(gx - 70, gy - 122, 140, 10);
      ctx.beginPath();
      ctx.moveTo(gx - 84, gy - 132);
      ctx.lineTo(gx + 84, gy - 132);
      ctx.lineTo(gx + 70, gy - 122);
      ctx.lineTo(gx - 70, gy - 122);
      ctx.closePath();
      ctx.fill();
      ctx.fillRect(gx - 60, gy - 84, 120, 6);

      ctx.fillStyle = '#080a0f';
      ctx.beginPath();
      ctx.moveTo(-20, H);
      for (let x = -20; x <= W + 40; x += 40) {
        ctx.lineTo(x, 400 - Math.sin(x * 0.006 + 1.4) * 40);
      }
      ctx.lineTo(W + 40, H);
      ctx.closePath();
      ctx.fill();

      for (let i = 0; i < 3; i++) {
        const fy = 300 + i * 62 + Math.sin(t * 0.2 + i) * 8;
        const fg = ctx.createLinearGradient(0, fy, 0, fy + 90);
        fg.addColorStop(0, 'rgba(120,130,160,0)');
        fg.addColorStop(0.5, `rgba(120,130,160,${0.045 - i * 0.01})`);
        fg.addColorStop(1, 'rgba(120,130,160,0)');
        ctx.fillStyle = fg;
        ctx.fillRect(0, fy, W, 90);
      }

      // branch + crow
      ctx.strokeStyle = '#0a0a0c';
      ctx.lineWidth = 13;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30, 96);
      ctx.quadraticCurveTo(120, 132, 258, 118);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(140, 128);
      ctx.quadraticCurveTo(178, 74, 210, 62);
      ctx.stroke();
      ctx.save();
      ctx.translate(214, 60);
      ctx.fillStyle = '#050507';
      ctx.beginPath();
      ctx.ellipse(0, 0, 17, 8, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-15, -6, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-21, -7);
      ctx.lineTo(-33, -4);
      ctx.lineTo(-21, -1);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(6, -3);
      ctx.quadraticCurveTo(20, -26, 33, -14);
      ctx.quadraticCurveTo(18, -10, 12, 0);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-2, 4);
      ctx.quadraticCurveTo(-10, 26, -20, 30);
      ctx.quadraticCurveTo(-8, 18, -6, 4);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = 'rgba(4,5,7,0.9)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 90; i++) {
        const x = (i * 41.7) % W;
        const h = 16 + ((i * 37) % 30);
        ctx.beginPath();
        ctx.moveTo(x, H);
        ctx.quadraticCurveTo(x + Math.sin(t * 0.8 + i) * 5, H - h * 0.6, x + Math.sin(t * 0.8 + i) * 10, H - h);
        ctx.stroke();
      }

      for (const f of this.feathers) {
        ctx.save();
        ctx.globalAlpha = f.a;
        ctx.translate(f.x, f.y);
        ctx.rotate(Math.sin(f.sway) * 0.7);
        ctx.fillStyle = '#cfc6b4';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5 * f.s, 1.6 * f.s, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 26; i++) {
        const x = ((i * 173 + t * 12) % (W + 60)) - 30;
        const y = H - ((i * 97 + t * 26) % (H + 100));
        ctx.globalAlpha = 0.12 + Math.abs(Math.sin(i + t)) * 0.16;
        ctx.fillStyle = '#e2703f';
        ctx.fillRect(x, y, 1.6, 1.6);
      }
      ctx.restore();

      const titleY = 200;
      UI.text(ctx, "THE CROW'S DREAM", W / 2, titleY, {
        size: 45, spacing: 10, align: 'center', color: '#e8dfcd', shadow: 'rgba(0,0,0,0.85)'
      });
      UI.text(ctx, 'an elegy in five dungeons, walked backwards', W / 2, titleY + 30, {
        size: 11.5, spacing: 2.6, align: 'center', color: 'rgba(232,223,205,0.45)'
      });
      ctx.save();
      ctx.strokeStyle = 'rgba(201,162,39,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(W / 2 - 160, titleY + 50);
      ctx.lineTo(W / 2 - 14, titleY + 50);
      ctx.moveTo(W / 2 + 14, titleY + 50);
      ctx.lineTo(W / 2 + 160, titleY + 50);
      ctx.stroke();
      ctx.fillStyle = 'rgba(201,162,39,0.6)';
      ctx.beginPath();
      ctx.moveTo(W / 2, titleY + 45);
      ctx.lineTo(W / 2 + 5, titleY + 50);
      ctx.lineTo(W / 2, titleY + 55);
      ctx.lineTo(W / 2 - 5, titleY + 50);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const opts = this.options(game);
      opts.forEach((o, i) => {
        const sel = i === this.index;
        const y = 330 + i * 40;
        if (sel) {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(W / 2 - 214, y - 22, 428, 34);
          ctx.strokeStyle = 'rgba(201,162,39,0.28)';
          ctx.strokeRect(W / 2 - 214, y - 22, 428, 34);
          ctx.restore();
        }
        UI.text(ctx, o.label, W / 2, y, {
          size: 13, spacing: 3.4, align: 'center',
          color: o.disabled ? 'rgba(232,223,205,0.22)' : sel ? '#f2e6cd' : 'rgba(232,223,205,0.55)'
        });
        if (sel && o.sub) {
          UI.text(ctx, o.sub, W / 2, y + 16, {
            size: 9.5, spacing: 1.3, align: 'center', color: 'rgba(201,162,39,0.55)'
          });
        }
      });

      UI.text(ctx, '↑ ↓  CHOOSE      ENTER  CONFIRM      M  MUTE', W / 2, H - 22, {
        size: 9, spacing: 2, align: 'center', color: 'rgba(232,223,205,0.26)', font: FONT_MONO
      });
      UI.text(ctx, 'a game about what you can carry', W - 24, H - 40, {
        size: 8.5, spacing: 1.6, align: 'right', color: 'rgba(232,223,205,0.18)'
      });

      if (this.help) this.drawHelp(ctx);
    },
    drawHelp(ctx) {
      ctx.save();
      ctx.fillStyle = 'rgba(4,4,5,0.92)';
      ctx.fillRect(0, 0, W, H);
      UI.text(ctx, 'HOW TO PLAY', W / 2, 58, { size: 20, spacing: 5, align: 'center', color: '#e4d8bd' });
      UI.hline(ctx, W / 2 - 240, 72, 480, 0.25);

      const lx = 100, rx = 512;
      UI.text(ctx, 'MOVEMENT', lx, 112, { size: 9, spacing: 2.4, color: 'rgba(201,162,39,0.7)' });
      const rows = [
        ['A / D  or  ← →', 'walk'],
        ['SPACE', 'jump · again in air with the Feather'],
        ['J  or  Z', 'strike, three-hit chain'],
        ['K  or  X', 'guard (stronger with the Shield)'],
        ['L  or  SHIFT', 'dash through danger'],
        ['H  or  Q', 'drink from the Vial'],
        ['E', 'interact at shrines and altars'],
        ['ESC', 'pause']
      ];
      rows.forEach((r, i) => {
        UI.text(ctx, r[0], lx, 140 + i * 26, { size: 10.5, color: 'rgba(232,223,205,0.8)', font: FONT_MONO });
        UI.text(ctx, r[1], lx + 132, 140 + i * 26, { size: 11, color: 'rgba(232,223,205,0.45)' });
      });

      UI.text(ctx, 'THE ROAD BACK', rx, 112, { size: 9, spacing: 2.4, color: 'rgba(201,162,39,0.7)' });
      UI.paragraph(ctx, 'You begin with every relic you own and cross the kingdom backwards. Each dungeon ends at an altar where one relic must be left behind.', rx, 138, 348, { size: 11.5, color: 'rgba(232,223,205,0.55)', lineHeight: 19 });
      UI.paragraph(ctx, 'The relics you give up decide what the next dungeon costs you. Embers burn, water drowns, dark blinds, gales throw you back. Choose badly and the road gets longer.', rx, 212, 348, { size: 11.5, color: 'rgba(232,223,205,0.55)', lineHeight: 19 });
      UI.paragraph(ctx, 'Shrines restore you and mark where you rise after death. Nothing else is given freely.', rx, 300, 348, { size: 11.5, color: 'rgba(232,223,205,0.42)', lineHeight: 19 });
      UI.paragraph(ctx, 'When the journey is done, New Game + follows the apprentice — walking the same road the other way, picking up every relic the old man left.', rx, 356, 348, { size: 11.5, color: 'rgba(201,162,39,0.62)', lineHeight: 19 });

      UI.text(ctx, 'ENTER  CLOSE', W / 2, H - 32, {
        size: 9, spacing: 2.6, align: 'center', color: 'rgba(232,223,205,0.3)', font: FONT_MONO
      });
      ctx.restore();
    }
  };

  /* ---------------- toasts ---------------- */

  UI.toasts = [];
  UI.toast = function (text, opts) {
    opts = opts || {};
    UI.toasts.push({ text, color: opts.color || '#e4d8bd', life: opts.life || 2.8, max: opts.life || 2.8 });
    if (UI.toasts.length > 3) UI.toasts.shift();
  };
  UI.updateToasts = function (dt) {
    for (let i = UI.toasts.length - 1; i >= 0; i--) {
      UI.toasts[i].life -= dt;
      if (UI.toasts[i].life <= 0) UI.toasts.splice(i, 1);
    }
  };
  UI.drawToasts = function (ctx) {
    UI.toasts.forEach((t, i) => {
      const a = U.clamp(t.life * 1.6, 0, 1) * U.clamp((t.max - t.life) * 3, 0, 1);
      const y = 126 + i * 26;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = '12px Georgia, serif';
      const wdt = ctx.measureText(t.text).width + 40;
      ctx.fillStyle = 'rgba(6,5,6,0.72)';
      ctx.fillRect(W / 2 - wdt / 2, y - 16, wdt, 23);
      ctx.strokeStyle = U.rgba(t.color, 0.3);
      ctx.strokeRect(W / 2 - wdt / 2, y - 16, wdt, 23);
      UI.text(ctx, t.text, W / 2, y, { size: 11.5, align: 'center', color: t.color });
      ctx.restore();
    });
  };

  G.UI = UI;
})(window.G);
