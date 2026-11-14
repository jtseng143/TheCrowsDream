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
      this.healthLag = U.damp(this.healthLag, hp, 3.2, 1 / 60);
      if (this.healthLag < hp) this.healthLag = hp;
      ctx.save();

      const tg = ctx.createLinearGradient(0, 0, 0, 118);
      tg.addColorStop(0, 'rgba(3,4,6,0.55)');
      tg.addColorStop(1, 'rgba(3,4,6,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(0, 0, W, 118);

      UI.text(ctx, world.mode === 'legacy' ? 'THE APPRENTICE' : 'THE OLD KNIGHT', 30, 27, {
        size: 9, spacing: 3.4, color: 'rgba(238,230,212,0.6)'
      });

      const bx = 30, by = 38, bw = 196;
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.fillRect(bx, by, bw, 2.6);
      ctx.fillStyle = 'rgba(150,60,50,0.55)';
      ctx.fillRect(bx, by, bw * this.healthLag, 2.6);
      const hg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      hg.addColorStop(0, hp < 0.3 ? '#e08a76' : '#f4ead4');
      hg.addColorStop(1, hp < 0.3 ? '#b04a3c' : '#cbb98f');
      ctx.fillStyle = hg;
      ctx.fillRect(bx, by, bw * hp, 2.6);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = U.rgba(hp < 0.3 ? '#ff9a84' : '#ffe9c2', 0.18);
      ctx.fillRect(bx, by - 2, bw * hp, 6);
      ctx.restore();
      // small diamond at the end of the bar
      ctx.fillStyle = 'rgba(236,226,206,0.4)';
      ctx.beginPath();
      ctx.moveTo(bx + bw + 8, by - 1);
      ctx.lineTo(bx + bw + 11, by + 1.3);
      ctx.lineTo(bx + bw + 8, by + 3.6);
      ctx.lineTo(bx + bw + 5, by + 1.3);
      ctx.closePath();
      ctx.fill();

      // stamina
      const sy = by + 8;
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      ctx.fillRect(bx, sy, 132, 1.6);
      ctx.fillStyle = 'rgba(158,206,186,0.55)';
      ctx.fillRect(bx, sy, 132 * U.clamp(p.stamina / p.maxStamina, 0, 1), 1.6);

      // draughts
      if (p.maxHeals > 0) {
        for (let i = 0; i < p.maxHeals; i++) {
          const dx = bx + 4 + i * 13, dy = by + 17;
          ctx.beginPath();
          ctx.arc(dx, dy, 3.2, 0, Math.PI * 2);
          ctx.fillStyle = i < p.heals ? 'rgba(247,217,168,0.8)' : 'rgba(247,217,168,0.14)';
          ctx.fill();
          if (i < p.heals) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = 'rgba(255,220,160,0.14)';
            ctx.beginPath();
            ctx.arc(dx, dy, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      // carried relics
      let rx = bx - 1;
      const ry = by + 32;
      const relics = p.items.filter(id => id !== 'blade');
      for (const id of relics) {
        const it = G.Items.get(id);
        if (!it) continue;
        ctx.save();
        ctx.globalAlpha = 0.5;
        ctx.translate(rx, ry);
        it.icon(ctx, 17, world.time);
        ctx.restore();
        rx += 20;
      }

      UI.text(ctx, `${lvl.dungeon.numeral}  ${lvl.dungeon.name.toUpperCase()}`, W - 30, 27, {
        size: 9, spacing: 2.8, align: 'right', color: 'rgba(238,230,212,0.55)'
      });
      UI.text(ctx, lvl.dungeon.chapter || lvl.dungeon.epithet, W - 30, 43, {
        size: 8.5, spacing: 1.6, align: 'right', color: 'rgba(238,230,212,0.28)'
      });
      if (p.maxHealth < 100) {
        UI.text(ctx, `VIGOR ${p.maxHealth}`, W - 30, 59, {
          size: 8, spacing: 1.6, align: 'right', color: 'rgba(232,154,116,0.45)'
        });
      }

      if (game.showControls > 0) {
        const a = U.clamp(game.showControls, 0, 1) * 0.42;
        UI.text(ctx, 'A / D  MOVE      SPACE  JUMP      J  STRIKE      K  GUARD      L  DASH      H  DRAUGHT', W / 2, H - 13, {
          size: 8.5, spacing: 1.7, align: 'center', color: '#efe6d4', font: FONT_MONO, alpha: a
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
        const a = k < 0.18 ? k / 0.18 : k > 0.78 ? (1 - k) / 0.22 : 1;
        ctx.save();
        ctx.globalAlpha = U.clamp(a, 0, 1);
        // letterbox
        const barH = H * 0.1 * Math.min(1, k * 4, (1 - k) * 4 + 0.2);
        ctx.fillStyle = 'rgba(4,3,5,0.92)';
        ctx.fillRect(0, 0, W, barH);
        ctx.fillRect(0, H - barH, W, barH);
        const g = ctx.createLinearGradient(0, H * 0.34, 0, H * 0.66);
        g.addColorStop(0, 'rgba(4,3,5,0)');
        g.addColorStop(0.5, 'rgba(4,3,5,0.55)');
        g.addColorStop(1, 'rgba(4,3,5,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, H * 0.3, W, H * 0.4);
        UI.hline(ctx, W / 2 - 150, H * 0.44, 300, 0.3);
        UI.text(ctx, b.cfg.name.toUpperCase(), W / 2, H * 0.5, {
          size: 30, spacing: 8, align: 'center', color: '#f2ead8', shadow: 'rgba(0,0,0,0.85)'
        });
        UI.text(ctx, b.cfg.epithet, W / 2, H * 0.5 + 25, {
          size: 10.5, spacing: 2.6, align: 'center', color: U.rgba(b.cfg.aura, 0.6)
        });
        UI.hline(ctx, W / 2 - 110, H * 0.5 + 40, 220, 0.2);
        ctx.restore();
        return;
      }
      this.reveal = Math.min(1, this.reveal + 0.03);
      const bw = 470, bh = 2.6, bx = (W - bw) / 2, by = H - 38;
      const hp = U.clamp(b.health / b.maxHealth, 0, 1);
      ctx.save();
      ctx.globalAlpha = this.reveal;
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(bx, by, bw, bh);
      const g = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      g.addColorStop(0, U.mix(b.cfg.aura, '#ffffff', 0.2));
      g.addColorStop(1, b.cfg.aura);
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw * hp, bh);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = U.rgba(b.cfg.aura, 0.16);
      ctx.fillRect(bx, by - 2.5, bw * hp, 7.5);
      ctx.restore();
      const thresholds = b.maxPhases >= 3 ? [0.34, 0.68] : [0.5];
      for (const t of thresholds) {
        ctx.fillStyle = 'rgba(6,5,7,0.9)';
        ctx.fillRect(bx + bw * t - 1, by - 2, 1.4, bh + 4);
      }
      UI.text(ctx, b.cfg.name.toUpperCase(), bx, by - 10, {
        size: 9.5, spacing: 2.8, color: 'rgba(242,234,216,0.8)'
      });
      if (b.tellLabel) {
        const pulse = 0.55 + Math.sin(performance.now() * 0.012) * 0.15;
        UI.text(ctx, 'INCOMING · ' + b.tellLabel, bx + bw / 2, by - 10, {
          size: 8.5, spacing: 2.4, align: 'center',
          color: U.rgba(b.cfg.aura, pulse)
        });
      }
      UI.text(ctx, U.roman(b.phase), bx + bw, by - 10, {
        size: 9, spacing: 2, align: 'right', color: U.rgba(b.cfg.aura, 0.7)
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

    advance() {
      const txt = this.page.text || '';
      if (txt && this.revealed < txt.length) {
        this.revealed = txt.length;
        return false;
      }
      if (this.i < this.pages.length - 1) {
        this.i++;
        this.revealed = 0;
        this.time = 0;
        G.Audio.sfx('ui', { volume: 0.7 });
        return false;
      }
      this.done = true;
      G.Audio.sfx('confirm', { volume: 0.5 });
      if (this.onDone) this.onDone();
      return true;
    }

    update(dt) {
      this.time += dt;
      this.fadeIn = Math.min(1, this.fadeIn + dt * 2);
      this.hold = (this.hold || 0) + dt;
      const txt = this.page.text || '';
      const revealRate = G.Input.down('confirm') ? 150 : 42;
      this.revealed = Math.min(txt.length, this.revealed + dt * revealRate);
      if (G.Input.justPressed('confirm')) {
        this.advance();
        this.hold = 0;
      } else if (G.Input.down('confirm') && (!txt || this.revealed >= txt.length)) {
        // holding the key keeps the pages moving
        if (this.hold > 0.45) {
          this.hold = 0;
          this.advance();
        }
      } else {
        this.hold = 0;
      }
      return this.done;
    }

    draw(ctx) {
      const page = this.page;
      ctx.save();
      ctx.globalAlpha = this.fadeIn;
      if (page.title) {
        ctx.fillStyle = '#050507';
        ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(W / 2, H * 0.48, 20, W / 2, H * 0.48, 460);
        g.addColorStop(0, 'rgba(190,160,120,0.10)');
        g.addColorStop(0.6, 'rgba(90,80,110,0.04)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        const bh = H * 0.1;
        ctx.fillStyle = '#030304';
        ctx.fillRect(0, 0, W, bh);
        ctx.fillRect(0, H - bh, W, bh);
        UI.text(ctx, page.title.toUpperCase(), W / 2, H * 0.47, {
          size: 31, spacing: 11, align: 'center', color: '#efe7d6', shadow: 'rgba(0,0,0,0.8)'
        });
        UI.hline(ctx, W / 2 - 220, H * 0.4, 440, 0.18);
        UI.hline(ctx, W / 2 - 150, H * 0.515, 300, 0.14);
        if (page.sub) {
          UI.text(ctx, page.sub, W / 2, H * 0.565, {
            size: 10.5, spacing: 3, align: 'center', color: 'rgba(238,230,212,0.42)'
          });
        }
        UI.text(ctx, 'ENTER  ·  HOLD TO PASS', W / 2, H - bh / 2 + 3, {
          size: 8, spacing: 2.6, align: 'center', color: 'rgba(238,230,212,0.3)', font: FONT_MONO
        });
      } else {
        const bh = H * 0.1;
        ctx.fillStyle = '#030304';
        ctx.fillRect(0, 0, W, bh);
        ctx.fillRect(0, H - bh, W, bh);
        const g = ctx.createLinearGradient(0, H * 0.45, 0, H);
        g.addColorStop(0, 'rgba(3,3,5,0)');
        g.addColorStop(1, 'rgba(3,3,5,0.86)');
        ctx.fillStyle = g;
        ctx.fillRect(0, H * 0.4, W, H * 0.6);
        const txt = (page.text || '').slice(0, Math.floor(this.revealed));
        UI.paragraph(ctx, txt, 118, H - 156, 724, { size: 18.5, color: 'rgba(242,235,222,0.95)', lineHeight: 31 });
        UI.text(ctx, this.i + 1 + ' / ' + this.pages.length, W - 118, H - bh / 2 + 3, {
          size: 8, spacing: 2.4, align: 'right', color: 'rgba(238,230,212,0.28)', font: FONT_MONO
        });
        UI.text(ctx, 'ENTER  ·  HOLD TO PASS', W / 2, H - bh / 2 + 3, {
          size: 8, spacing: 2.6, align: 'center', color: 'rgba(238,230,212,0.22)', font: FONT_MONO
        });
      }
      ctx.restore();
    }
  };

  /* ---------------- training prompts ---------------- */

  UI.Tutorial = class {
    constructor(steps) {
      this.steps = (steps || []).map(s => Object.assign({}, s, { done: false }));
      this.index = 0;
      this.time = 0;
      this.fade = 0;
      this.doneFlash = 0;
      this.active = this.steps.length > 0;
      this._lastCx = 0;
    }

    get step() { return this.steps[this.index]; }

    _completed(step, world) {
      const p = world.player;
      if (!p) return false;
      switch (step.action) {
        case 'move': return Math.abs(p.vx) > 45 || p.cx > step.x + 130;
        case 'jump': return !p.onGround && p.vy < 0;
        case 'attack': return p.attackTimer > 0;
        case 'guard': return p.guarding;
        case 'dash': return p.dashTimer > 0;
        case 'heal': return p.healTimer > 0 || G.Input.justPressed('heal') || G.Input.down('heal');
        case 'gate': return world.bossStarted;
        default: return false;
      }
    }

    update(dt, world) {
      if (!this.active || !world || !world.player) return;
      this.time += dt;
      if (world.bossStarted) { this.active = false; world.level.trainingFocus = null; return; }
      if (this.doneFlash > 0) this.doneFlash = Math.max(0, this.doneFlash - dt);
      const p = world.player;
      this._lastCx = p.cx;
      let step = this.step;
      if (!step) { this.active = false; return; }
      const near = p.cx > step.x - 70;
      this.fade = U.damp(this.fade, near ? 1 : 0, 8, dt);
      world.level.trainingFocus = step.id;
      if (!near) return;
      if (this._completed(step, world)) {
        this.doneFlash = 0.9;
        step.done = true;
        if (this.index < this.steps.length - 1) {
          this.index++;
        } else {
          this.active = false;
          UI.toast('TRAINING COMPLETE', { color: '#d8c08a', life: 2.4 });
        }
        this.fade = 0;
      } else if (step.action !== 'gate' && p.cx > step.x + 240) {
        step.done = true;
        if (this.index < this.steps.length - 1) this.index++;
        this.fade = 0;
      }
    }

    draw(ctx) {
      if (!this.active) return;
      const step = this.step;
      if (!step) return;
      const a = U.clamp(this.fade, 0, 1) * (1 - this.doneFlash * 0.15);
      if (a <= 0.01) return;
      const w = 560, h = 68;
      const x = W / 2 - w / 2;
      const y = 126;
      ctx.save();
      ctx.globalAlpha = a;
      // painted parchment panel with a torn lower edge
      const bg = ctx.createLinearGradient(0, y, 0, y + h);
      bg.addColorStop(0, 'rgba(13,11,13,0.88)');
      bg.addColorStop(1, 'rgba(7,6,9,0.94)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.moveTo(x + 5, y);
      ctx.lineTo(x + w - 7, y + 1);
      ctx.lineTo(x + w, y + 12);
      ctx.lineTo(x + w - 4, y + h - 5);
      ctx.lineTo(x + w * 0.68, y + h);
      ctx.lineTo(x + w * 0.66, y + h - 3);
      ctx.lineTo(x + w * 0.33, y + h + 1);
      ctx.lineTo(x + w * 0.31, y + h - 2);
      ctx.lineTo(x + 3, y + h - 4);
      ctx.lineTo(x, y + 10);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(201,162,39,0.28)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // keycap
      const kx = x + 18, ky = y + 15, kw = 76, kh = 34;
      const kg = ctx.createLinearGradient(0, ky, 0, ky + kh);
      kg.addColorStop(0, 'rgba(48,40,31,0.95)');
      kg.addColorStop(1, 'rgba(20,16,13,0.98)');
      ctx.fillStyle = kg;
      ctx.fillRect(kx, ky, kw, kh);
      ctx.strokeStyle = 'rgba(226,198,132,0.55)';
      ctx.strokeRect(kx + 0.5, ky + 0.5, kw - 1, kh - 1);
      ctx.strokeStyle = 'rgba(255,246,220,0.10)';
      ctx.strokeRect(kx + 3.5, ky + 3.5, kw - 7, kh - 7);
      UI.text(ctx, step.key, kx + kw / 2, ky + 22, {
        size: 11, spacing: 1.4, align: 'center', color: '#f3e6c8', font: FONT_MONO
      });

      UI.text(ctx, 'TRAINING', x + 112, y + 18, {
        size: 7, spacing: 2.6, color: 'rgba(201,162,39,0.6)', font: FONT_MONO
      });
      UI.text(ctx, step.title, x + 112, y + 34, {
        size: 12, spacing: 2.8, color: '#f4ead3'
      });
      UI.text(ctx, step.body, x + 112, y + 50, {
        size: 9.8, color: 'rgba(232,224,208,0.62)'
      });
      UI.text(ctx, step.hint, x + 112, y + 61, {
        size: 7, spacing: 1.4, color: 'rgba(201,162,39,0.45)', font: FONT_MONO
      });

      // progress pips
      for (let i = 0; i < this.steps.length; i++) {
        const px = x + w - 16 - (this.steps.length - 1 - i) * 10;
        ctx.fillStyle = i === this.index ? 'rgba(232,205,138,0.85)'
          : i < this.index ? 'rgba(201,162,39,0.4)' : 'rgba(232,224,208,0.12)';
        ctx.beginPath();
        ctx.arc(px, y + h - 9, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (this.doneFlash > 0) {
        ctx.globalAlpha = Math.min(1, this.doneFlash * 2);
        UI.text(ctx, '✓', x + w / 2, y - 8, {
          size: 16, align: 'center', color: '#d8c08a'
        });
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
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, 'rgba(4,4,7,0.93)');
      bg.addColorStop(0.5, 'rgba(6,6,10,0.9)');
      bg.addColorStop(1, 'rgba(3,3,5,0.96)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      if (it) {
        const g = ctx.createRadialGradient(560, 300, 20, 560, 300, 480);
        g.addColorStop(0, U.rgba(it.color, 0.09));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      UI.text(ctx, 'WHAT YOU LEAVE', W / 2, 56, {
        size: 20, spacing: 9, align: 'center', color: '#efe7d6'
      });
      UI.hline(ctx, W / 2 - 220, 70, 440, 0.22);
      UI.text(ctx, 'The road home is long, and your shoulders are not what they were.', W / 2, 92, {
        size: 11, align: 'center', color: 'rgba(238,230,212,0.36)', font: FONT_BODY
      });

      const lx = 76, ly = 122, lw = 352;
      this.items.forEach((item, i) => {
        const sel = i === this.index;
        const y = ly + i * 45;
        if (sel) {
          ctx.save();
          const g = ctx.createLinearGradient(lx, y, lx + lw, y);
          g.addColorStop(0, U.rgba(item.color, 0.10));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(lx, y - 4, lw, 40);
          ctx.fillStyle = U.rgba(item.color, 0.7);
          ctx.fillRect(lx, y - 4, 1.6, 40);
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = sel ? 1 : 0.42;
        ctx.translate(lx + 22, y + 15);
        item.icon(ctx, 28, this.time);
        ctx.restore();
        UI.text(ctx, item.name, lx + 44, y + 12, {
          size: 13, color: sel ? '#f4ecdc' : 'rgba(238,230,212,0.62)'
        });
        UI.text(ctx, item.kind + '  ·  ' + item.stat, lx + 44, y + 27, {
          size: 8.5, spacing: 0.8, color: sel ? U.rgba(item.color, 0.8) : 'rgba(238,230,212,0.25)'
        });
      });

      if (it) {
        const dx = 470, dw = 414;
        ctx.save();
        ctx.strokeStyle = 'rgba(238,230,212,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(448, 124);
        ctx.lineTo(448, 424);
        ctx.stroke();
        ctx.restore();
        UI.text(ctx, it.name, dx, 150, { size: 19, color: '#f4ecdc' });
        UI.text(ctx, it.kind.toUpperCase() + '  ·  ' + it.stat, dx, 169, {
          size: 8.5, spacing: 1.8, color: U.rgba(it.color, 0.8)
        });
        UI.paragraph(ctx, it.short, dx, 194, dw - 10, { size: 12.5, color: 'rgba(238,230,212,0.5)', lineHeight: 20 });
        UI.hline(ctx, dx, 248, dw - 20, 0.12);
        UI.text(ctx, 'IF LEFT BEHIND', dx, 268, { size: 8, spacing: 2.4, color: 'rgba(232,154,116,0.66)' });
        UI.paragraph(ctx, it.wound, dx, 286, dw - 10, { size: 11.5, color: 'rgba(232,170,146,0.78)', lineHeight: 18 });
        UI.text(ctx, 'WHY', dx, 344, { size: 8, spacing: 2.4, color: 'rgba(238,230,212,0.32)' });
        UI.paragraph(ctx, it.leaveWhy, dx, 361, dw - 10, { size: 11, color: 'rgba(238,230,212,0.45)', lineHeight: 16.5 });
      }

      UI.hline(ctx, 70, 448, W - 140, 0.14);
      UI.text(ctx, 'THE ROAD AHEAD', 70, 468, { size: 8, spacing: 2.6, color: 'rgba(238,230,212,0.3)' });
      UI.text(ctx, this.omen, 70, 488, { size: 12, color: 'rgba(238,230,212,0.55)' });
      UI.text(ctx, '◀ ▶  CHOOSE          ENTER  LEAVE IT BEHIND', W - 70, 488, {
        size: 8, spacing: 2.2, align: 'right', color: 'rgba(214,190,130,0.6)', font: FONT_MONO
      });

      if (this.chosen) {
        const a = U.clamp(this.quoteTimer * 2, 0, 1) * U.clamp((3.4 - this.quoteTimer) * 2, 0, 1);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(3,3,5,0.9)';
        ctx.fillRect(0, 0, W, H);
        const g = ctx.createRadialGradient(W / 2, H * 0.46, 20, W / 2, H * 0.46, 420);
        g.addColorStop(0, U.rgba(this.chosen.color, 0.1));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
        UI.text(ctx, this.chosen.name.toUpperCase(), W / 2, H * 0.38, {
          size: 12, spacing: 4.5, align: 'center', color: this.chosen.color
        });
        UI.text(ctx, this.chosen.leave, W / 2, H * 0.47, {
          size: 19, align: 'center', color: '#efe7d6'
        });
        UI.text(ctx, 'You set it down, and do not look back.', W / 2, H * 0.55, {
          size: 11, align: 'center', color: 'rgba(238,230,212,0.4)'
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
      this.memories = opts.memories || [];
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
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, 'rgba(4,4,7,0.92)');
      bg.addColorStop(1, 'rgba(3,3,5,0.96)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      const vg = ctx.createRadialGradient(320, 280, 30, 320, 280, 460);
      vg.addColorStop(0, 'rgba(190,170,140,0.05)');
      vg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);

      UI.text(ctx, 'REST A MOMENT', 76, 64, { size: 17, spacing: 6, color: '#efe7d6' });
      UI.text(ctx, 'The road does not get shorter while you sit.', 76, 84, {
        size: 10.5, color: 'rgba(238,230,212,0.34)'
      });
      UI.hline(ctx, 76, 98, W - 152, 0.12);

      const items = G.Items.ordered(this.player.items);
      items.forEach((it, i) => {
        const y = 122 + i * 44;
        const sel = i === this.detail;
        if (sel) {
          ctx.save();
          const g = ctx.createLinearGradient(76, y, 420, y);
          g.addColorStop(0, U.rgba(it.color, 0.1));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.fillRect(76, y - 4, 344, 38);
          ctx.fillStyle = U.rgba(it.color, 0.65);
          ctx.fillRect(76, y - 4, 1.4, 38);
          ctx.restore();
        }
        ctx.save();
        ctx.globalAlpha = sel ? 1 : 0.5;
        ctx.translate(96, y + 14);
        it.icon(ctx, 27, this.time);
        ctx.restore();
        UI.text(ctx, it.name, 116, y + 11, { size: 12, color: sel ? '#f4ecdc' : 'rgba(238,230,212,0.6)' });
        UI.text(ctx, it.kind + ' · ' + it.stat, 116, y + 25, {
          size: 8, color: sel ? U.rgba(it.color, 0.75) : 'rgba(238,230,212,0.24)'
        });
      });

      const cur = items[this.detail] || items[0];
      if (cur) {
        UI.text(ctx, cur.name, 480, 140, { size: 17, color: '#f4ecdc' });
        UI.text(ctx, cur.effect, 480, 159, { size: 10, color: U.rgba(cur.color, 0.8) });
        UI.paragraph(ctx, cur.short, 480, 182, 390, { size: 11.5, color: 'rgba(238,230,212,0.45)', lineHeight: 18 });
        UI.text(ctx, 'A / J — NEXT RELIC', 480, 238, {
          size: 8, spacing: 1.8, color: 'rgba(238,230,212,0.24)', font: FONT_MONO
        });
      }

      const p = this.player;
      const lvl = this.world.level;
      UI.hline(ctx, 480, 258, 400, 0.1);
      UI.text(ctx, `VIGOR ${p.maxHealth}     STRIKE ${p.damage[0]} / ${p.damage[1]} / ${p.damage[2]}     DRAUGHTS ${p.heals}/${p.maxHeals}`, 480, 278, {
        size: 8.5, spacing: 1.2, color: 'rgba(238,230,212,0.38)', font: FONT_MONO
      });
      UI.text(ctx, `${lvl.dungeon.numeral}  ${lvl.dungeon.name}`, 480, 296, {
        size: 9, spacing: 1.8, color: 'rgba(238,230,212,0.28)'
      });

      // memory journal
      const memTitles = [];
      for (const id of ['order', 'plough', 'mira', 'name', 'window']) {
        let title = '· · ·';
        for (const key in G.Story.memories) {
          if (G.Story.memories[key].id === id) title = G.Story.memories[key].title;
        }
        memTitles.push({ title, known: this.memories.indexOf(id) >= 0 });
      }
      UI.text(ctx, `WHAT YOU REMEMBER   ${this.memories.length}/5`, 480, 330, {
        size: 8, spacing: 2.2, color: 'rgba(214,190,130,0.55)'
      });
      memTitles.forEach((m, i) => {
        UI.text(ctx, m.known ? m.title : '· · ·', 480 + (i % 2) * 0, 348 + i * 15, {
          size: 8.5, spacing: 1.4,
          color: m.known ? 'rgba(238,230,212,0.5)' : 'rgba(238,230,212,0.13)'
        });
      });

      this.options.forEach((o, i) => {
        const sel = i === this.index;
        const x = 76 + i * 230;
        if (sel) {
          ctx.fillStyle = 'rgba(214,190,130,0.8)';
          ctx.beginPath();
          ctx.moveTo(x - 10, 500);
          ctx.lineTo(x - 6, 503);
          ctx.lineTo(x - 10, 506);
          ctx.lineTo(x - 14, 503);
          ctx.closePath();
          ctx.fill();
        }
        UI.text(ctx, o, x, 507, {
          size: 10.5, spacing: 2.6, color: sel ? '#f4ecdc' : 'rgba(238,230,212,0.3)'
        });
      });
      UI.text(ctx, 'A/D MOVE   SPACE JUMP   J STRIKE   K GUARD   L DASH   H DRAUGHT   E INTERACT', W - 76, 507, {
        size: 7.5, spacing: 0.6, align: 'right', color: 'rgba(238,230,212,0.2)', font: FONT_MONO
      });
      UI.text(ctx, 'M — MUTE', W - 76, 527, {
        size: 7.5, spacing: 1.6, align: 'right', color: 'rgba(238,230,212,0.18)', font: FONT_MONO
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

    advanceLine() {
      const line = this.lines[this.index] || '';
      if (this.reveal < line.length) { this.reveal = line.length; return; }
      if (this.index < this.lines.length - 1) {
        this.index++;
        this.reveal = 0;
        G.Audio.sfx('ui');
      } else {
        this.phase = 'choice';
        this.hold = 0;
        G.Audio.sfx('confirm', { volume: 0.6 });
      }
    }

    update(dt) {
      this.time += dt;
      if (this.phase === 'lines') {
        const line = this.lines[this.index] || '';
        const held = G.Input.down('confirm');
        this.reveal = Math.min(line.length, this.reveal + dt * (held ? 120 : 34));
        if (G.Input.justPressed('confirm')) {
          this.advanceLine();
          this.hold = 0;
        } else if (held && this.reveal >= line.length) {
          this.hold = (this.hold || 0) + dt;
          if (this.hold > 0.5) { this.hold = 0; this.advanceLine(); }
        } else {
          this.hold = 0;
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
        const y = 330 + i * 38;
        if (p.x > W / 2 - 220 && p.x < W / 2 + 220 && p.y > y - 24 && p.y < y + 12) {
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
      const cam = { x: 260 + t * 3 + Math.sin(t * 0.05) * 60 };
      const cliffs = G.Dungeons.get('cliffs');
      G.Backdrop.drawBack(ctx, cliffs, cam, t * 0.5);
      const ov = ctx.createLinearGradient(0, 0, 0, H);
      ov.addColorStop(0, 'rgba(4,5,9,0.5)');
      ov.addColorStop(0.45, 'rgba(4,5,9,0.42)');
      ov.addColorStop(0.75, 'rgba(4,5,9,0.7)');
      ov.addColorStop(1, 'rgba(3,4,7,0.95)');
      ctx.fillStyle = ov;
      ctx.fillRect(0, 0, W, H);
      if (G.FX && G.FX.Screen && G.FX.Screen.drawWatercolor) {
        G.FX.Screen.drawWatercolor(ctx, cliffs.theme);
      }

      // branch and crow, high left
      ctx.strokeStyle = 'rgba(5,6,10,0.95)';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-30, 92);
      ctx.quadraticCurveTo(110, 128, 232, 112);
      ctx.stroke();
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(126, 122);
      ctx.quadraticCurveTo(160, 74, 192, 64);
      ctx.stroke();
      const crowSprite = G.Sprites && G.Sprites.draw(ctx, 'crow', 196, 86, 72, 72, { alpha: 0.95 });
      if (!crowSprite) {
        ctx.save();
        ctx.translate(196, 62);
        ctx.fillStyle = '#05060a';
        ctx.beginPath();
        ctx.ellipse(0, 0, 16, 7.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(-14, -5.5, 6.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-19.5, -6.5);
        ctx.lineTo(-31, -3.8);
        ctx.lineTo(-19.5, -1);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(5, -3);
        ctx.quadraticCurveTo(18, -24, 31, -13);
        ctx.quadraticCurveTo(17, -9, 11, 0);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-2, 4);
        ctx.quadraticCurveTo(-9, 24, -19, 28);
        ctx.quadraticCurveTo(-8, 17, -6, 4);
        ctx.fill();
        ctx.fillStyle = 'rgba(240,220,170,0.6)';
        ctx.fillRect(-16.4, -6.6, 1.2, 1.2);
        ctx.restore();
      }

      // drifting feathers
      for (const f of this.feathers) {
        ctx.save();
        ctx.globalAlpha = f.a;
        ctx.translate(f.x, f.y);
        ctx.rotate(Math.sin(f.sway) * 0.7);
        ctx.fillStyle = '#d8cfbc';
        ctx.beginPath();
        ctx.ellipse(0, 0, 5 * f.s, 1.5 * f.s, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // title
      const ty = 206;
      UI.hline(ctx, W / 2 - 250, ty - 52, 500, 0.16);
      UI.text(ctx, "THE CROW'S DREAM", W / 2, ty, {
        size: 45, spacing: 13, align: 'center', color: '#f2ebdb', shadow: 'rgba(0,0,0,0.7)'
      });
      UI.text(ctx, 'a journey home, in reverse', W / 2, ty + 30, {
        size: 10.5, spacing: 4, align: 'center', color: 'rgba(240,232,216,0.4)'
      });
      ctx.save();
      ctx.fillStyle = 'rgba(214,190,130,0.55)';
      ctx.beginPath();
      ctx.moveTo(W / 2, ty + 52);
      ctx.lineTo(W / 2 + 4, ty + 56);
      ctx.lineTo(W / 2, ty + 60);
      ctx.lineTo(W / 2 - 4, ty + 56);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const opts = this.options(game);
      opts.forEach((o, i) => {
        const sel = i === this.index;
        const y = 330 + i * 38;
        if (sel) {
          ctx.fillStyle = 'rgba(214,190,130,0.7)';
          ctx.beginPath();
          ctx.moveTo(W / 2 - 196, y - 4);
          ctx.lineTo(W / 2 - 192, y);
          ctx.lineTo(W / 2 - 196, y + 4);
          ctx.lineTo(W / 2 - 200, y);
          ctx.closePath();
          ctx.fill();
          UI.hline(ctx, W / 2 - 176, y + 9, 352, 0.16);
        }
        UI.text(ctx, o.label, W / 2, y, {
          size: 11.5, spacing: 4.2, align: 'center',
          color: o.disabled ? 'rgba(238,230,212,0.18)' : sel ? '#f6f0e2' : 'rgba(238,230,212,0.45)'
        });
        if (sel && o.sub) {
          UI.text(ctx, o.sub, W / 2, y + 19, {
            size: 8.5, spacing: 1.6, align: 'center', color: 'rgba(214,190,130,0.5)'
          });
        }
      });

      UI.text(ctx, '↑ ↓  CHOOSE      ENTER  CONFIRM      M  MUTE', W / 2, H - 24, {
        size: 8, spacing: 2.6, align: 'center', color: 'rgba(238,230,212,0.22)', font: FONT_MONO
      });
      UI.text(ctx, 'a game about what you carry', W - 26, H - 44, {
        size: 8, spacing: 1.8, align: 'right', color: 'rgba(238,230,212,0.16)'
      });

      if (this.help) this.drawHelp(ctx);
    },
    drawHelp(ctx) {
      ctx.save();
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, 'rgba(4,4,7,0.95)');
      bg.addColorStop(1, 'rgba(3,3,5,0.98)');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      UI.text(ctx, 'HOW TO PLAY', W / 2, 56, { size: 16, spacing: 7, align: 'center', color: '#efe7d6' });
      UI.hline(ctx, W / 2 - 210, 72, 420, 0.2);

      const lx = 100, rx = 512;
      UI.text(ctx, 'MOVEMENT', lx, 112, { size: 8, spacing: 2.8, color: 'rgba(214,190,130,0.6)' });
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
        UI.text(ctx, r[0], lx, 138 + i * 25, { size: 9.5, color: 'rgba(238,230,212,0.72)', font: FONT_MONO });
        UI.text(ctx, r[1], lx + 128, 138 + i * 25, { size: 10.5, color: 'rgba(238,230,212,0.4)' });
      });

      UI.text(ctx, 'THE ROAD BACK', rx, 112, { size: 8, spacing: 2.8, color: 'rgba(214,190,130,0.6)' });
      UI.paragraph(ctx, 'You begin with every relic you own and cross the kingdom backwards. Each dungeon ends at an altar where one relic must be left behind.', rx, 136, 348, { size: 11, color: 'rgba(238,230,212,0.5)', lineHeight: 18 });
      UI.paragraph(ctx, 'The relics you give up decide what the next dungeon costs you. Embers burn, water drowns, dark blinds, gales throw you back. Choose badly and the road gets longer.', rx, 206, 348, { size: 11, color: 'rgba(238,230,212,0.5)', lineHeight: 18 });
      UI.paragraph(ctx, 'Memory wisps hold pieces of the old man\'s past. Touch them and carry what they show you. Shrines restore you and mark where you rise after death.', rx, 288, 348, { size: 11, color: 'rgba(238,230,212,0.38)', lineHeight: 18 });
      UI.paragraph(ctx, 'When the journey is done, New Game + follows the apprentice — the same road the other way, picking up every relic the old man left.', rx, 356, 348, { size: 11, color: 'rgba(214,190,130,0.58)', lineHeight: 18 });

      UI.text(ctx, 'ENTER  CLOSE', W / 2, H - 30, {
        size: 8, spacing: 2.8, align: 'center', color: 'rgba(238,230,212,0.26)', font: FONT_MONO
      });
      ctx.restore();
    }
  };

  /* ---------------- memory fragments ---------------- */

  UI.Memory = class {
    constructor(memory, onDone) {
      this.memory = memory || { title: '', lines: [] };
      this.onDone = onDone || function () {};
      this.time = 0;
      this.reveal = 0;
      this.done = false;
      this.fade = 0;
      this.closing = 0;
    }

    get allText() { return (this.memory.lines || []).join(' '); }

    update(dt) {
      this.time += dt;
      if (this.closing > 0) {
        this.closing -= dt;
        if (this.closing <= 0) {
          this.done = true;
          this.onDone();
        }
        return this.done;
      }
      this.fade = Math.min(1, this.fade + dt * 2.2);
      this.reveal += dt * 30;
      const held = G.Input.down('confirm');
      if (held) this.reveal += dt * 90;
      const total = this.allText.length;
      if (G.Input.justPressed('confirm') || G.Input.justPressed('interact')) {
        if (this.reveal < total) this.reveal = total;
        else { this.closing = 0.5; G.Audio.sfx('ui', { volume: 0.5 }); }
      } else if (held && this.reveal >= total) {
        this.holdClose = (this.holdClose || 0) + dt;
        if (this.holdClose > 0.6) { this.holdClose = 0; this.closing = 0.5; G.Audio.sfx('ui', { volume: 0.5 }); }
      } else {
        this.holdClose = 0;
      }
      return false;
    }

    draw(ctx) {
      const out = this.closing > 0 ? 1 - (this.closing / 0.5) : 1;
      ctx.save();
      ctx.globalAlpha = U.clamp(this.fade * out, 0, 1);
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(4,4,8,0.72)');
      g.addColorStop(0.45, 'rgba(4,4,8,0.84)');
      g.addColorStop(1, 'rgba(4,4,8,0.92)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      const vg = ctx.createRadialGradient(W / 2, H * 0.48, 30, W / 2, H * 0.48, 480);
      vg.addColorStop(0, 'rgba(160,140,120,0.06)');
      vg.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, W, H);

      UI.text(ctx, 'A MEMORY', W / 2, 128, {
        size: 9.5, spacing: 4.5, align: 'center', color: 'rgba(201,162,39,0.7)'
      });
      UI.text(ctx, (this.memory.title || '').toUpperCase(), W / 2, 178, {
        size: 27, spacing: 7, align: 'center', color: '#efe6d4', shadow: 'rgba(0,0,0,0.6)'
      });
      UI.hline(ctx, W / 2 - 200, 198, 400, 0.25);

      let shown = this.reveal;
      let y = 252;
      const lines = this.memory.lines || [];
      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (shown <= 0) break;
        const part = line.slice(0, Math.max(0, Math.floor(shown)));
        shown -= line.length;
        const wrapped = UI.wrap(ctx, part, 620, 17.5);
        const used = UI.paragraph(ctx, part, W / 2 - 310, y, 620, {
          size: 17.5, color: 'rgba(232,225,210,0.92)', lineHeight: 29
        });
        y += Math.max(29, used) + 16;
      }

      const total = this.allText.length;
      if (this.reveal >= total && this.closing <= 0) {
        const pulse = 0.35 + Math.sin(this.time * 3) * 0.15;
        UI.text(ctx, 'ENTER — CARRY IT', W / 2, H - 58, {
          size: 9, spacing: 2.6, align: 'center', color: `rgba(201,162,39,${pulse + 0.3})`, font: FONT_MONO
        });
      }
      ctx.restore();
    }
  };

  /* ---------------- whispers (non-blocking story lines) ---------------- */

  UI.whisperText = '';
  UI.whisperLife = 0;
  UI.whisperMax = 7;

  UI.whisper = function (text) {
    UI.whisperText = text;
    UI.whisperLife = UI.whisperMax;
    G.Audio.sfx('ui', { volume: 0.25, pitch: 0.8 });
  };

  UI.updateWhisper = function (dt) {
    if (UI.whisperLife > 0) UI.whisperLife = Math.max(0, UI.whisperLife - dt);
  };

  UI.drawWhisper = function (ctx) {
    if (!UI.whisperText || UI.whisperLife <= 0) return;
    const t = UI.whisperLife;
    const a = Math.min(1, (UI.whisperMax - t) * 1.6) * Math.min(1, t * 0.9);
    const yy = H - 78 - Math.min(10, (UI.whisperMax - t) * 8);
    ctx.save();
    ctx.globalAlpha = a * 0.95;
    ctx.font = 'italic 15px Georgia, serif';
    const wdt = Math.min(760, ctx.measureText(UI.whisperText).width);
    const g = ctx.createLinearGradient(W / 2 - wdt / 2 - 80, 0, W / 2 + wdt / 2 + 80, 0);
    g.addColorStop(0, 'rgba(3,3,5,0)');
    g.addColorStop(0.2, 'rgba(3,3,5,0.55)');
    g.addColorStop(0.8, 'rgba(3,3,5,0.55)');
    g.addColorStop(1, 'rgba(3,3,5,0)');
    ctx.fillStyle = g;
    ctx.fillRect(W / 2 - wdt / 2 - 80, yy - 26, wdt + 160, 40);
    UI.text(ctx, UI.whisperText, W / 2, yy, {
      size: 15, align: 'center', color: 'rgba(233,226,212,0.9)', font: FONT_BODY
    });
    ctx.restore();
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
