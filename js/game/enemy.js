/* Enemies, projectiles, and the dungeon wardens. */
(function (G) {
  'use strict';
  const U = G.U;

  const TYPES = {
    wraith: { hp: 46, w: 24, h: 38, speed: 58, dmg: 12, color: '#b9a6e0', behavior: 'lunge' },
    hound:  { hp: 54, w: 36, h: 24, speed: 130, dmg: 14, color: '#c96a3f', behavior: 'charge' },
    archer: { hp: 36, w: 20, h: 36, speed: 46, dmg: 11, color: '#8fb3c9', behavior: 'shoot' },
    watcher:{ hp: 32, w: 28, h: 28, speed: 40, dmg: 10, color: '#cbb6ff', behavior: 'orb' },
    dummy:  { hp: 120, w: 26, h: 40, speed: 0, dmg: 0, color: '#c9a27a', behavior: 'dummy' }
  };

  const WINDUP = { hound: 0.64, wraith: 0.58, archer: 0.82, watcher: 0.74 };

  class Enemy {
    constructor(spawn, world) {
      const cfg = TYPES[spawn.type] || TYPES.wraith;
      this.cfg = cfg;
      this.type = spawn.type || 'wraith';
      this.w = cfg.w;
      this.h = cfg.h;
      this.x = spawn.x - this.w / 2;
      this.y = spawn.y;
      this.vx = 0;
      this.vy = 0;
      this.facing = -1;
      this.maxHealth = Math.round(cfg.hp * (1 + 0.15 * world.dungeonIndex) * (world.ngPlus ? 1.2 : 1));
      this.health = this.maxHealth;
      this.dmg = Math.round(cfg.dmg * (1 + 0.1 * world.dungeonIndex) * (world.ngPlus ? 1.15 : 1));
      this.dead = false;
      this.deadTimer = 0;
      this.flash = 0;
      this.stun = 0;
      this.t = Math.random() * 10;
      this.attackCd = U.rand(Math.random, 0.4, 1.6);
      this.state = 'idle';
      this.stateTimer = 0;
      this.hover = this.type === 'wraith' || this.type === 'watcher';
      this.grounded = false;
      this.hitPlayerCd = 0;
      this.chargeDir = 0;
      this.homeY = this.y;
      this.homeX = this.x;
      this.dummy = this.type === 'dummy';
      this.frail = !!spawn.frail;
      this.aimPoint = null;
      this.playerDist = 999;
      if (this.dummy) {
        this.maxHealth = 120;
        this.health = 120;
        this.dmg = 0;
      } else if (this.frail) {
        this.maxHealth = Math.max(12, Math.round(this.maxHealth * 0.55));
        this.health = this.maxHealth;
        this.dmg = Math.max(3, Math.round(this.dmg * 0.5));
      }
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    hurt(dmg, fromX, opts) {
      if (this.dead) return;
      opts = opts || {};
      this.health -= dmg;
      this.flash = 0.14;
      if (!this.dummy && (this.state === 'windup' || this.state === 'aim' || this.state === 'cast')) {
        this.state = 'idle';
        this.attackCd = Math.max(this.attackCd, 0.8);
        this.aimPoint = null;
      }
      this.stun = Math.max(this.stun, opts.stun || 0.22);
      const dir = this.cx < fromX ? -1 : 1;
      this.vx += dir * (opts.knock || 90);
      if (this.hover) this.vy -= 30;
      G.FX.FloatText.add(this.cx, this.y - 6, `${dmg}`, {
        color: opts.crit ? '#ffe08a' : '#e8dfcd', size: opts.crit ? 17 : 13
      });
      G.FX.Particles.burst(this.cx, this.cy, opts.crit ? 14 : 7, {
        colors: [this.cfg.color, '#e8dfcd', '#7d1f21'], speedMin: 40, speedMax: opts.crit ? 260 : 160,
        lifeMin: 0.12, lifeMax: 0.4, sizeMin: 1, sizeMax: 2.6, type: 'square'
      });
      if (this.health <= 0) {
        this.health = 0;
        this.dead = true;
        this.deadTimer = 0;
        G.Audio.sfx('hit', { pitch: 0.7, volume: 0.8 });
        G.FX.Particles.burst(this.cx, this.cy, 26, {
          colors: [this.cfg.color, '#ffffff', '#6a5a80'], speedMin: 20, speedMax: 210,
          lifeMin: 0.3, lifeMax: 1.0, sizeMin: 1.2, sizeMax: 3.4
        });
      } else {
        G.Audio.sfx('hit', { pitch: 0.9 + Math.random() * 0.3 });
      }
    }
    update(dt, world) {
      this.t += dt;
      this.flash = Math.max(0, this.flash - dt);
      this.hitPlayerCd = Math.max(0, this.hitPlayerCd - dt);
      if (this.dead) {
        this.deadTimer += dt;
        if (this.dummy) {
          if (this.deadTimer > 2.1) {
            this.dead = false;
            this.deadTimer = 0;
            this.health = this.maxHealth;
            this.flash = 0;
            this.x = this.homeX;
            this.y = this.homeY;
            this.vx = 0; this.vy = 0;
            G.FX.Particles.burst(this.cx, this.cy, 16, {
              colors: ['#e6c88f', '#fff3d0', this.cfg.color], speedMin: 20, speedMax: 120,
              lifeMin: 0.3, lifeMax: 0.9, sizeMin: 1, sizeMax: 2.6
            });
          }
          return;
        }
        this.vy += 300 * dt;
        this.y += this.vy * dt;
        return;
      }
      this.stun = Math.max(0, this.stun - dt);
      this.attackCd = Math.max(0, this.attackCd - dt);
      this.stateTimer = Math.max(0, this.stateTimer - dt);

      const p = world.player;
      if (!p || p.dead) { this.vx *= Math.pow(0.05, dt); return; }
      const dx = p.cx - this.cx;
      const dist = Math.abs(dx);
      this.playerDist = dist;
      const dir = dx > 0 ? 1 : -1;

      if (this.dummy) {
        this.facing = dir;
        this.vx = 0;
        this.vy = 0;
        return;
      }

      if (this.stun <= 0 && Math.abs(dx) > 6) this.facing = dir;
      const spd = this.cfg.speed * (world.ngPlus ? 1.12 : 1);
      const aggro = 460;

      if (this.stun > 0) {
        this.vx *= Math.pow(0.02, dt);
      } else if (this.type === 'hound') {
        if (this.state === 'windup') {
          this.vx *= Math.pow(0.02, dt);
          if (this.stateTimer <= 0) {
            this.state = 'charge';
            this.stateTimer = 0.42;
            this.chargeDir = dir;
            G.Audio.sfx('roar', { pitch: 1.7, volume: 0.4 });
            G.FX.Particles.burst(this.cx, this.y + this.h, 8, {
              colors: ['#c96a3f'], speedMin: 40, speedMax: 140, angle: -Math.PI / 2,
              spread: 2, grav: 500, lifeMin: 0.2, lifeMax: 0.5
            });
          }
        } else if (this.state === 'charge') {
          this.vx = this.chargeDir * spd * 2.6;
          if (this.stateTimer <= 0) {
            this.state = 'idle';
            this.attackCd = 1.5;
          }
        } else {
          this.vx = U.approach(this.vx, dist < aggro ? dir * spd : 0, 700 * dt);
          if (dist < 150 && this.attackCd <= 0) {
            this.state = 'windup';
            this.stateTimer = WINDUP.hound;
            G.Audio.sfx('ui', { pitch: 1.6, volume: 0.5 });
          }
        }
      } else if (this.type === 'wraith') {
        if (this.state === 'windup') {
          this.vx *= Math.pow(0.05, dt);
          this.y += Math.sin(this.t * 30) * 0.4;
          if (this.stateTimer <= 0) {
            this.state = 'dash';
            this.stateTimer = 0.34;
            this.vx = dir * 420;
            G.Audio.sfx('swing', { pitch: 0.55 });
          }
        } else if (this.state === 'dash') {
          this.vx *= Math.pow(0.3, dt);
          if (this.stateTimer <= 0) { this.state = 'idle'; this.attackCd = 1.4; }
        } else if (dist < aggro) {
          this.vx = U.approach(this.vx, dir * spd, 240 * dt);
          this.y += Math.sin(this.t * 2) * 20 * dt;
          if (dist < 200 && this.attackCd <= 0) {
            this.state = 'windup';
            this.stateTimer = WINDUP.wraith;
            G.Audio.sfx('ui', { pitch: 0.6, volume: 0.45 });
          }
        } else {
          this.vx = U.approach(this.vx, 0, 120 * dt);
          this.y += Math.sin(this.t * 1.4) * 12 * dt;
        }
        if (this.state !== 'dash') {
          const targetY = p.y + p.h - this.h - 16;
          this.y = U.damp(this.y, targetY, 1.5, dt);
        }
      } else if (this.type === 'archer') {
        this.vy += 1500 * dt;
        if (dist < aggro && this.attackCd <= 0) {
          this.state = 'aim';
          this.stateTimer = WINDUP.archer;
          this.attackCd = 2.3;
          this.aimPoint = { x: p.cx, y: p.cy };
          G.Audio.sfx('ui', { pitch: 0.9 });
        }
        if (this.state === 'aim') {
          this.aimPoint = { x: p.cx, y: p.cy };
        }
        if (this.state === 'aim' && this.stateTimer <= 0) {
          this.state = 'idle';
          const sx = this.cx + dir * 12, sy = this.cy - 4;
          const ang = Math.atan2(p.cy - sy, p.cx - sx);
          world.projectiles.push({
            x: sx, y: sy, vx: Math.cos(ang) * 330, vy: Math.sin(ang) * 330,
            r: 4, dmg: this.dmg, life: 3, color: '#cfe3ee', enemy: true, type: 'arrow'
          });
          G.FX.Particles.burst(sx, sy, 10, {
            colors: ['#fff8dc', '#cfe3ee'], speedMin: 30, speedMax: 150,
            angle: ang, spread: 0.8, lifeMin: 0.1, lifeMax: 0.35, sizeMin: 1, sizeMax: 2.4
          });
          this.aimPoint = null;
          G.Audio.sfx('swing', { pitch: 1.6, volume: 0.5 });
        }
        if (dist < 90) this.vx = U.approach(this.vx, -dir * spd, 500 * dt);
        else this.vx = U.approach(this.vx, 0, 400 * dt);
      } else if (this.type === 'watcher') {
        const targetY = p.y + p.h - this.h - 60;
        this.y = U.damp(this.y, targetY, 1.1, dt);
        if (dist < aggro) {
          this.vx = U.approach(this.vx, dir * spd * 0.5, 120 * dt);
          if (this.attackCd <= 0) {
            this.attackCd = 2.8;
            this.state = 'cast';
            this.stateTimer = WINDUP.watcher;
            this.aimPoint = { x: p.cx, y: p.cy };
            G.Audio.sfx('ui', { pitch: 1.45, volume: 0.35 });
          }
        } else {
          this.vx = U.approach(this.vx, 0, 80 * dt);
        }
        if (this.state === 'cast') {
          this.aimPoint = { x: p.cx, y: p.cy };
        }
        if (this.state === 'cast' && this.stateTimer <= 0) {
          this.state = 'idle';
          world.projectiles.push({
            x: this.cx, y: this.cy, vx: dir * 130, vy: 0,
            r: 7, dmg: this.dmg, life: 4.2, color: '#cbb6ff', enemy: true,
            type: 'orb', homing: 0.9, target: p
          });
          G.FX.Particles.burst(this.cx, this.cy, 14, {
            colors: ['#e6d6ff', '#cbb6ff'], speedMin: 20, speedMax: 150,
            lifeMin: 0.2, lifeMax: 0.6, sizeMin: 1.4, sizeMax: 3.2
          });
          this.aimPoint = null;
          G.Audio.sfx('roar', { pitch: 2.2, volume: 0.3 });
        }
      }
      this.x += this.vx * dt;
      if (!this.hover) this.y += this.vy * dt;

      if (!this.hover) {
        this.grounded = false;
        for (const s of world.solids) {
          if (!U.aabb(this, s)) continue;
          if (this.vy >= 0 && this.y + this.h - this.vy * dt <= s.y + 8) {
            this.y = s.y - this.h;
            this.vy = 0;
            this.grounded = true;
          } else if (this.vy < 0) {
            this.y = s.y + s.h;
            this.vy = 0;
          }
        }
        if (this.type === 'hound' && this.grounded && Math.abs(this.vx) > 10) {
          const ahead = { x: this.cx + this.facing * 18, y: this.y + this.h + 2, w: 4, h: 4 };
          if (!world.solids.some(s => U.aabb(ahead, s))) this.vy = -420;
        }
      }
      const ch = world.chamberAt(this.cx);
      if (ch) this.x = U.clamp(this.x, ch.start + 10, ch.end - this.w - 10);

      if (this.hitPlayerCd <= 0 && !p.dead && U.aabb(this, p)) {
        const aggressive = this.type === 'hound' ? this.state === 'charge'
          : this.type === 'wraith' ? this.state === 'dash'
          : this.type !== 'archer' && this.type !== 'watcher';
        if (aggressive) {
          p.hurt(this.dmg, this.cx);
          this.hitPlayerCd = 0.6;
          if (this.type === 'hound') this.vx *= -0.3;
          if (this.type === 'wraith') { this.state = 'idle'; this.attackCd = 1.2; }
        }
      }
    }
    _tellInfo() {
      if (this.dummy) return null;
      const t = this.type;
      if (t === 'hound') {
        if (this.state === 'windup') {
          return { color: '#ff8a3c', label: 'CHARGE', kind: 'line', t: 1 - this.stateTimer / WINDUP.hound };
        }
        if (this.state === 'charge') return { color: '#ffc06a', label: 'CHARGING', active: true, kind: 'line', t: 1 };
      } else if (t === 'wraith') {
        if (this.state === 'windup') {
          return { color: '#d9b8ff', label: 'DASH', kind: 'line', t: 1 - this.stateTimer / WINDUP.wraith };
        }
        if (this.state === 'dash') return { color: '#eedcff', label: 'DASHING', active: true, kind: 'line', t: 1 };
      } else if (t === 'archer') {
        if (this.state === 'aim') {
          return { color: '#bfe6ff', label: 'SHOT', kind: 'aim', t: 1 - this.stateTimer / WINDUP.archer };
        }
      } else if (t === 'watcher') {
        if (this.state === 'cast') {
          return { color: '#d3b0ff', label: 'CAST', kind: 'lock', t: 1 - this.stateTimer / WINDUP.watcher };
        }
      }
      return null;
    }

    _drawTelegraph(ctx, time, size) {
      const info = this._tellInfo();
      if (!info) return;
      const cx = this.cx;
      const cy = this.cy - 4;
      const k = U.clamp(info.t || 0, 0, 1);
      const pulse = 0.5 + 0.5 * Math.sin(time * 15);
      const top = this.y + this.h - size * 0.88;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = info.color;
      ctx.fillStyle = info.color;

      // body halo ring: grows as the blow approaches
      ctx.globalAlpha = 0.28 + 0.42 * k;
      ctx.lineWidth = info.active ? 3.2 : 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.34 + k * size * 0.12 + pulse * 2, 0, Math.PI * 2);
      ctx.stroke();

      // rotating dashed warning ring
      ctx.globalAlpha = 0.22 + 0.35 * k;
      ctx.setLineDash([4, 7]);
      ctx.lineDashOffset = -time * 26;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.46 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // direction / target indicators
      if (info.kind === 'line') {
        const gy = this.type === 'hound' ? this.y + this.h - 3 : this.cy;
        const ex = cx + this.facing * (this.type === 'hound' ? 230 : 175);
        ctx.globalAlpha = 0.16 + 0.34 * k;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx + this.facing * 8, gy);
        ctx.lineTo(ex, gy);
        ctx.stroke();
        ctx.globalAlpha = 0.3 + 0.45 * k;
        for (let i = 0; i < 3; i++) {
          const px = cx + this.facing * (36 + i * 42 + ((time * 55) % 42));
          ctx.beginPath();
          ctx.moveTo(px - this.facing * 7, gy - 7);
          ctx.lineTo(px, gy);
          ctx.lineTo(px - this.facing * 7, gy + 7);
          ctx.stroke();
        }
      } else if (info.kind === 'aim' && this.aimPoint) {
        ctx.globalAlpha = 0.14 + 0.3 * k;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([5, 8]);
        ctx.lineDashOffset = -time * 40;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 6);
        ctx.lineTo(this.aimPoint.x, this.aimPoint.y);
        ctx.stroke();
        ctx.setLineDash([]);
        const r = 15 + pulse * 2;
        ctx.globalAlpha = 0.35 + 0.45 * k;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(this.aimPoint.x, this.aimPoint.y, r, 0, Math.PI * 2);
        ctx.moveTo(this.aimPoint.x - r - 5, this.aimPoint.y);
        ctx.lineTo(this.aimPoint.x - r + 3, this.aimPoint.y);
        ctx.moveTo(this.aimPoint.x + r - 3, this.aimPoint.y);
        ctx.lineTo(this.aimPoint.x + r + 5, this.aimPoint.y);
        ctx.stroke();
      } else if (info.kind === 'lock' && this.aimPoint) {
        const r = 34 - 10 * k + pulse * 3;
        ctx.globalAlpha = 0.25 + 0.4 * k;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(this.aimPoint.x, this.aimPoint.y, r, time * 1.2, time * 1.2 + Math.PI * 1.35);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(this.aimPoint.x, this.aimPoint.y, r * 0.55, -time * 1.4, -time * 1.4 + Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(this.aimPoint.x, this.aimPoint.y);
        ctx.globalAlpha = 0.12 + 0.2 * k;
        ctx.stroke();
      }
      ctx.restore();

      // ink label — explicit, readable at a glance
      ctx.save();
      ctx.textAlign = 'center';
      ctx.globalAlpha = 0.62 + 0.36 * k;
      ctx.fillStyle = info.color;
      ctx.font = '700 9px Georgia, serif';
      ctx.fillText('! ' + info.label, cx, top - 6);
      ctx.restore();
    }

    _drawEnemyBar(ctx, size) {
      const show = this.dummy || this.health < this.maxHealth || this.playerDist < 250;
      if (!show) return;
      const top = this.y + this.h - size * 0.88;
      const w = this.dummy ? 46 : 38;
      const x = this.cx - w / 2;
      const y = top - 2;
      const ratio = U.clamp(this.health / this.maxHealth, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = 'rgba(4,3,6,0.7)';
      ctx.fillRect(x - 1, y - 1, w + 2, 4.4);
      ctx.fillStyle = this.dummy ? '#d8b878' : U.mix(this.cfg.color, '#ff6a5a', 1 - ratio);
      ctx.fillRect(x, y, w * ratio, 2.6);
      ctx.strokeStyle = 'rgba(240,230,210,0.22)';
      ctx.lineWidth = 0.7;
      ctx.strokeRect(x - 1, y - 1, w + 2, 4.4);
      if (this.dummy) {
        ctx.fillStyle = 'rgba(238,222,186,0.55)';
        ctx.font = '6.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('EFFIGY', this.cx, y - 5);
      }
      ctx.restore();
    }

    draw(ctx, time) {
      const alpha = this.dead ? Math.max(0, 1 - this.deadTimer * 2) : 1;
      if (alpha <= 0) return;
      const flash = this.flash > 0;
      const bodyCol = flash ? '#f6f2ea' : this.cfg.color;
      const pale = flash ? '#ffffff' : '#ece4d2';

      // ---- hand-painted SVG creature ----
      const spr = G.Sprites && G.Sprites.enemyName(this.type);
      const hasSprite = !!(spr && G.Sprites.has(spr));
      if (!hasSprite && !this.dead) this._drawTelegraph(ctx, time, this.h * 2.1);
      if (hasSprite) {
        const feet = this.y + this.h;
        const bob = this.type === 'dummy' ? 0 : Math.sin((time + this.t) * 1.6) * 1.4;
        const size = this.type === 'dummy' ? this.h * 2.25
          : this.type === 'hound' ? this.h * 2.2 : this.h * 2.05;
        ctx.save();
        ctx.globalAlpha = alpha;
        // grounding shadow
        const sh = ctx.createRadialGradient(this.cx, feet + 1, 2, this.cx, feet + 1, size * 0.32);
        sh.addColorStop(0, 'rgba(0,0,0,0.46)');
        sh.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sh;
        ctx.beginPath();
        ctx.ellipse(this.cx, feet + 1, size * 0.32, size * 0.09, 0, 0, Math.PI * 2);
        ctx.fill();
        const aura = ctx.createRadialGradient(this.cx, this.cy, 2, this.cx, this.cy, size * 0.55);
        aura.addColorStop(0, U.rgba(this.cfg.color, 0.15));
        aura.addColorStop(1, U.rgba(this.cfg.color, 0));
        ctx.fillStyle = aura;
        ctx.fillRect(this.cx - size * 0.55, this.cy - size * 0.55, size * 1.1, size * 1.1);
        if (!this.dead) this._drawTelegraph(ctx, time, size);
        G.Sprites.draw(ctx, spr, this.cx, feet + bob, size, size, {
          flip: this.facing < 0,
          alpha: 1
        });
        if (flash) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.55;
          G.Sprites.draw(ctx, spr, this.cx, feet + bob, size, size, { flip: this.facing < 0 });
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = alpha;
        if (!this.dead) this._drawEnemyBar(ctx, size);
        if (this.state === 'slamWind' || this.state === 'dashWind') {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.16 + Math.sin(time * 20) * 0.06;
          ctx.fillStyle = this.cfg.aura || this.cfg.color;
          ctx.beginPath();
          ctx.ellipse(this.cx, feet, size * 0.4, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        return;
      }

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(this.cx, this.y + this.h);
      ctx.scale(this.facing, 1);
      const t = time + this.t;

      if (this.type === 'wraith') {
        const bob = Math.sin(t * 1.9) * 2.6;
        const h = this.h;
        // aura
        const ag = ctx.createRadialGradient(0, -h * 0.6, 2, 0, -h * 0.6, h * 0.9);
        ag.addColorStop(0, U.rgba(bodyCol, 0.18));
        ag.addColorStop(1, U.rgba(bodyCol, 0));
        ctx.fillStyle = ag;
        ctx.beginPath();
        ctx.arc(0, -h * 0.6, h * 0.9, 0, Math.PI * 2);
        ctx.fill();
        // cloak silhouette
        const g = ctx.createLinearGradient(0, -h + bob, 0, 6);
        g.addColorStop(0, U.mix(bodyCol, '#1a1722', 0.35));
        g.addColorStop(0.5, U.mix(bodyCol, '#12101a', 0.65));
        g.addColorStop(1, 'rgba(10,9,14,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-6, -h + 10 + bob);
        ctx.quadraticCurveTo(-13, -h * 0.55 + bob, -7 + Math.sin(t * 2.4) * 3, -2);
        ctx.quadraticCurveTo(-3, 4, 0, 8);
        ctx.quadraticCurveTo(4, 1, 7 + Math.sin(t * 2.4 + 1) * 3, -4);
        ctx.quadraticCurveTo(13, -h * 0.55 + bob, 6, -h + 10 + bob);
        ctx.closePath();
        ctx.fill();
        // rim
        ctx.strokeStyle = U.rgba(this.cfg.color, 0.3);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(6, -h + 11 + bob);
        ctx.quadraticCurveTo(12, -h * 0.55 + bob, 6, -6);
        ctx.stroke();
        // arms
        ctx.strokeStyle = U.mix(bodyCol, '#0f0d16', 0.55);
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (const sx of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(sx * 5, -h * 0.65 + bob);
          ctx.quadraticCurveTo(sx * 10, -h * 0.4 + bob, sx * 7 + Math.sin(t * 2 + sx) * 2, -h * 0.22 + bob);
          ctx.stroke();
        }
        // mask
        ctx.fillStyle = pale;
        ctx.beginPath();
        ctx.ellipse(0, -h + 8 + bob, 5.2, 6.2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#12101a';
        ctx.beginPath();
        ctx.ellipse(-1.6, -h + 8 + bob, 1.1, 2.4, 0, 0, Math.PI * 2);
        ctx.ellipse(1.8, -h + 8 + bob, 1.1, 2.4, 0, 0, Math.PI * 2);
        ctx.fill();
        if (this.state === 'windup') {
          ctx.strokeStyle = U.rgba('#f4e7c6', 0.5);
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(0, -h * 0.6, h * 0.55, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (this.type === 'hound') {
        const run = Math.sin(t * 14) * 2;
        // body
        const g = ctx.createLinearGradient(0, -22, 0, -2);
        g.addColorStop(0, U.mix(bodyCol, '#1a1210', 0.35));
        g.addColorStop(1, '#120d0c');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, -12, 16, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        // spine ridge
        ctx.strokeStyle = U.rgba(this.cfg.color, 0.55);
        ctx.lineWidth = 1.4;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * 5, -18);
          ctx.lineTo(i * 5 + 1, -25 - (2 - Math.abs(i)) * 2);
          ctx.stroke();
        }
        // legs
        ctx.strokeStyle = '#161010';
        ctx.lineWidth = 2.6;
        for (const lx of [-9, -3, 5, 11]) {
          ctx.beginPath();
          ctx.moveTo(lx, -8);
          ctx.lineTo(lx + run * (lx % 2 === 0 ? 1 : -1), 0);
          ctx.stroke();
        }
        // head
        ctx.fillStyle = U.mix(bodyCol, '#1a1210', 0.3);
        ctx.beginPath();
        ctx.moveTo(9, -19);
        ctx.quadraticCurveTo(18, -18, 22, -13);
        ctx.lineTo(17, -8);
        ctx.lineTo(7, -9);
        ctx.closePath();
        ctx.fill();
        // ember eye
        ctx.fillStyle = flash ? '#fff' : '#ffcf9a';
        ctx.beginPath();
        ctx.arc(16, -14, 1.6, 0, Math.PI * 2);
        ctx.fill();
        if (this.state === 'windup') {
          ctx.fillStyle = U.rgba(this.cfg.color, 0.18);
          ctx.beginPath();
          ctx.ellipse(0, -10, 22, 13, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (this.type === 'archer') {
        const h = this.h;
        // cloak
        const g = ctx.createLinearGradient(0, -h, 0, 0);
        g.addColorStop(0, U.mix(bodyCol, '#1a1720', 0.5));
        g.addColorStop(1, '#0e0c12');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-5, -h + 8);
        ctx.quadraticCurveTo(-9, -h * 0.5, -6, 0);
        ctx.lineTo(7, 0);
        ctx.quadraticCurveTo(8, -h * 0.5, 5, -h + 8);
        ctx.closePath();
        ctx.fill();
        // mask
        ctx.fillStyle = pale;
        ctx.beginPath();
        ctx.ellipse(0, -h + 7, 4.4, 5.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#12101a';
        ctx.beginPath();
        ctx.ellipse(1.2, -h + 7, 1, 2.1, 0, 0, Math.PI * 2);
        ctx.fill();
        // bow
        ctx.strokeStyle = U.rgba('#e7d9b8', 0.7);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(9, -h * 0.55, 12, -1.15, 1.15);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(232,223,205,0.4)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(14, -h * 0.55 - 10);
        ctx.lineTo(this.state === 'aim' ? 5 : 11, -h * 0.55);
        ctx.lineTo(14, -h * 0.55 + 10);
        ctx.stroke();
        if (this.state === 'aim') {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const g2 = ctx.createRadialGradient(10, -h * 0.55, 1, 10, -h * 0.55, 16);
          g2.addColorStop(0, 'rgba(255,240,200,0.5)');
          g2.addColorStop(1, 'rgba(255,240,200,0)');
          ctx.fillStyle = g2;
          ctx.beginPath();
          ctx.arc(10, -h * 0.55, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      } else if (this.type === 'watcher') {
        const bob = Math.sin(t * 2.2) * 2;
        const r = this.w * 0.55;
        // aura
        const g = ctx.createRadialGradient(0, -14 + bob, 2, 0, -14 + bob, r * 2.6);
        g.addColorStop(0, U.rgba(this.cfg.color, 0.28));
        g.addColorStop(1, U.rgba(this.cfg.color, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, -14 + bob, r * 2.6, 0, Math.PI * 2);
        ctx.fill();
        // tendrils
        ctx.strokeStyle = U.rgba(this.cfg.color, 0.35);
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + Math.sin(t * 0.8 + i) * 0.2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * r * 0.5, -14 + bob + Math.sin(a) * r * 0.4);
          ctx.quadraticCurveTo(Math.cos(a) * r, -14 + bob + Math.sin(a) * r, Math.cos(a) * r * 1.7, -14 + bob + Math.sin(a) * r * 1.6 + 10);
          ctx.stroke();
        }
        // orb
        ctx.fillStyle = '#100d18';
        ctx.beginPath();
        ctx.arc(0, -14 + bob, r, 0, Math.PI * 2);
        ctx.fill();
        // eye
        ctx.fillStyle = pale;
        ctx.beginPath();
        ctx.ellipse(1.5, -14 + bob, r * 0.5, r * 0.72, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2a1e44';
        ctx.beginPath();
        ctx.arc(1.5, -14 + bob, r * 0.24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.7)';
        ctx.beginPath();
        ctx.arc(0.4, -15.5 + bob, 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  class Boss {
    constructor(cfg, world, x, y) {
      this.cfg = cfg;
      this.w = 54 * (cfg.scale || 1.3) * 0.72;
      this.h = 84 * (cfg.scale || 1.3);
      this.x = x - this.w / 2;
      this.y = y + 70 - this.h;
      this.homeY = this.y;
      this.vx = 0;
      this.vy = 0;
      this.facing = -1;
      this.maxHealth = Math.round(cfg.hp * (1 + 0.1 * world.dungeonIndex) * (world.ngPlus ? 1.35 : 1));
      this.health = this.maxHealth;
      this.phase = 1;
      this.maxPhases = cfg.phases || 2;
      this.dmg = Math.round((cfg.key === 'sovereign' ? 19 : 15) * (1 + 0.08 * world.dungeonIndex) * (world.ngPlus ? 1.2 : 1));
      this.dead = false;
      this.deathTimer = 0;
      this.flash = 0;
      this.t = 0;
      this.intro = 1.6;
      this.transition = 0;
      this.state = 'idle';
      this.stateTimer = 0;
      this.actionCd = 1.2;
      this.burstLeft = 0;
      this.burstTimer = 0;
      this.hitCd = 0;
      this.grounded = false;
      this.airborne = false;
      this.shockDone = false;
      this.contactCd = 0;
      this.alpha = 1;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    hurt(dmg, fromX, opts) {
      opts = opts || {};
      if (this.dead) return;
      if (this.intro > 0 || this.transition > 0) {
        G.FX.FloatText.add(this.cx, this.y - 10, 'SEALED', { color: '#b9a6e0', size: 13 });
        return;
      }
      this.health -= dmg;
      this.flash = 0.12;
      G.FX.FloatText.add(this.cx + (Math.random() - 0.5) * 30, this.y + 20, `${dmg}`, {
        color: opts.crit ? '#ffe08a' : '#f2e6cd', size: opts.crit ? 20 : 15
      });
      G.FX.Particles.burst(this.cx + (fromX < this.cx ? -20 : 20), this.cy, opts.crit ? 16 : 8, {
        colors: ['#ffe08a', this.cfg.color, '#ffffff'], speedMin: 50, speedMax: 300,
        lifeMin: 0.15, lifeMax: 0.5, sizeMin: 1.2, sizeMax: 3, type: 'square'
      });
      G.Audio.sfx('hit', { pitch: 0.55 });
      const ratio = this.health / this.maxHealth;
      const nextPhase = this.maxPhases >= 3
        ? (ratio <= 0.34 ? 3 : ratio <= 0.68 ? 2 : 1)
        : (ratio <= 0.5 ? 2 : 1);
      if (nextPhase > this.phase && this.health > 0) {
        this.phase = nextPhase;
        this.transition = 1.15;
        this.state = 'idle';
        this.vx = 0;
        this.vy = 0;
        G.Audio.sfx('roar', { pitch: 1.2 - nextPhase * 0.1 });
        G.FX.Camera.kick(16);
        G.FX.Screen.doFlash(this.cfg.aura, 0.4);
        G.FX.Particles.burst(this.cx, this.cy, 60, {
          colors: [this.cfg.aura, this.cfg.color, '#ffffff'], speedMin: 60, speedMax: 420,
          lifeMin: 0.4, lifeMax: 1.2, sizeMin: 1.4, sizeMax: 4
        });
        for (let i = 0; i < 3; i++) {
          world.projectiles.push({
            x: this.cx, y: this.cy, vx: Math.cos(i * 2.1) * 200, vy: Math.sin(i * 2.1) * 200,
            r: 10, dmg: this.dmg, life: 1.6, color: this.cfg.aura, enemy: true, type: 'orb'
          });
        }
      }
      if (this.health <= 0 && !this.dead) {
        this.health = 0;
        this.dead = true;
        this.deathTimer = 0;
        this.vx = 0;
        this.vy = 0;
        G.Audio.sfx('roar', { pitch: 0.7, volume: 1 });
        G.Audio.sfx('seal');
        G.FX.Camera.kick(22);
        G.FX.Screen.doFlash('#ffffff', 0.65);
        G.FX.Screen.hit(0.14);
        G.FX.Particles.burst(this.cx, this.cy, 90, {
          colors: [this.cfg.aura, this.cfg.color, '#ffffff', '#ffe08a'],
          speedMin: 40, speedMax: 520, lifeMin: 0.6, lifeMax: 2.0, sizeMin: 1.4, sizeMax: 5
        });
        for (let i = 0; i < 10; i++) {
          G.FX.Particles.spawn({
            x: this.cx + (Math.random() - 0.5) * 60, y: this.cy + (Math.random() - 0.5) * 70,
            vx: (Math.random() - 0.5) * 60, vy: -30 - Math.random() * 80, life: 1.2 + Math.random(),
            size: 6, endSize: 22, color: this.cfg.aura, alpha: 0.35, type: 'smoke', additive: false
          });
        }
      }
    }
    update(dt, world) {
      this.t += dt;
      this.flash = Math.max(0, this.flash - dt);
      this.contactCd = Math.max(0, this.contactCd - dt);
      if (!world.bossStarted && !this.dead) return;
      if (this.dead) {
        this.deathTimer += dt;
        this.alpha = Math.max(0, 1 - this.deathTimer * 0.75);
        if (this.deathTimer < 1.4 && Math.random() < 0.5) {
          G.FX.Particles.spawn({
            x: this.cx + (Math.random() - 0.5) * this.w, y: this.y + Math.random() * this.h,
            vx: (Math.random() - 0.5) * 40, vy: -50 - Math.random() * 90,
            life: 0.6, size: 2.6, endSize: 0, color: this.cfg.aura
          });
        }
        return;
      }
      if (this.intro > 0) {
        this.intro -= dt;
        if (this.intro <= 0) {
          G.FX.Screen.doFlash(this.cfg.aura, 0.25);
          G.FX.Camera.kick(9);
        }
        return;
      }
      if (this.transition > 0) {
        this.transition -= dt;
        if (Math.random() < 0.6) {
          G.FX.Particles.spawn({
            x: this.cx + (Math.random() - 0.5) * this.w * 1.6,
            y: this.y + Math.random() * this.h,
            vx: 0, vy: -80 - Math.random() * 120, life: 0.5, size: 2.4, endSize: 0,
            color: this.cfg.aura
          });
        }
        return;
      }

      const p = world.player;
      if (!p) return;
      const arena = world.level.bossArena;
      const dir = p.cx > this.cx ? 1 : -1;
      const dist = Math.abs(p.cx - this.cx);
      if (this.state !== 'dash' && this.state !== 'slamAir') this.facing = dir;

      this.vy += 1900 * dt;
      this.y += this.vy * dt;
      this.x += this.vx * dt;
      const floor = G.Level.GROUND_Y - this.h;
      if (this.y >= floor) {
        this.y = floor;
        if (this.state === 'slamAir') {
          this.vy = 0;
          this.vx = 0;
          this.state = 'recover';
          this.stateTimer = 0.5;
          this._shockwave(world);
        } else {
          this.vy = 0;
        }
      }
      if (arena) this.x = U.clamp(this.x, arena.x + 10, arena.x + arena.w - this.w - 10);

      if (this.state === 'idle') {
        this.vx = U.approach(this.vx, dist > 190 ? dir * (44 + this.phase * 16) : 0, 400 * dt);
        this.actionCd -= dt;
        if (this.actionCd <= 0) this._chooseAttack(world, p, dist);
      } else if (this.state === 'slamWind') {
        this.vx *= Math.pow(0.05, dt);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'slamAir';
          this.vy = -760;
          this.vx = U.clamp((p.cx - this.cx) * 1.2, -430, 430);
          G.Audio.sfx('jump', { pitch: 0.4 });
          G.FX.Particles.burst(this.cx, this.y + this.h, 16, {
            colors: [this.cfg.aura, '#ffffff'], speedMin: 40, speedMax: 220,
            angle: -Math.PI / 2, spread: 2.4, grav: 500, lifeMin: 0.2, lifeMax: 0.6
          });
        }
      } else if (this.state === 'dashWind') {
        this.vx *= Math.pow(0.02, dt);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'dash';
          this.stateTimer = 0.42;
          this.vx = dir * 700;
          G.Audio.sfx('dash', { pitch: 0.5 });
          G.FX.Camera.kick(6);
        }
      } else if (this.state === 'dash') {
        this.stateTimer -= dt;
        if (Math.random() < 0.8) {
          G.FX.Particles.spawn({
            x: this.cx - dir * 26, y: this.y + this.h - Math.random() * 40,
            vx: -dir * 120, vy: -30, life: 0.4, size: 3, endSize: 0,
            color: this.cfg.aura, alpha: 0.6
          });
        }
        if (this.stateTimer <= 0) {
          this.state = 'recover';
          this.stateTimer = 0.55;
        }
      } else if (this.state === 'volleyWind') {
        this.vx *= Math.pow(0.05, dt);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'volley';
          this.burstLeft = this.phase >= 2 ? 5 : 3;
          this.burstTimer = 0;
        }
      } else if (this.state === 'volley') {
        this.burstTimer -= dt;
        if (this.burstTimer <= 0 && this.burstLeft > 0) {
          this.burstTimer = 0.14;
          this.burstLeft--;
          const ang = Math.atan2(p.cy - (this.cy - 10), p.cx - this.cx);
          const speed = 300 + this.phase * 30;
          const off = (this.burstLeft % 2 === 0 ? -0.14 : 0.14) * (this.phase >= 2 ? 1.6 : 1);
          world.projectiles.push({
            x: this.cx + this.facing * 20, y: this.cy - 14,
            vx: Math.cos(ang + off) * speed, vy: Math.sin(ang + off) * speed,
            r: 7, dmg: this.dmg, life: 2.6, color: this.cfg.aura, enemy: true, type: 'orb'
          });
          G.Audio.sfx('swing', { pitch: 0.8, volume: 0.6 });
        }
        if (this.burstLeft <= 0) {
          this.state = 'recover';
          this.stateTimer = 0.45;
        }
      } else if (this.state === 'summonWind') {
        this.vx *= Math.pow(0.05, dt);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'recover';
          this.stateTimer = 0.6;
          world.spawnAdds(this, 2);
          G.Audio.sfx('roar', { pitch: 1.6 });
          G.FX.Particles.burst(this.cx, this.cy, 34, {
            colors: [this.cfg.aura, '#2a1e44', '#ffffff'], speedMin: 40, speedMax: 240,
            lifeMin: 0.3, lifeMax: 0.9, sizeMin: 1.5, sizeMax: 3.6
          });
        }
      } else if (this.state === 'sweepWind') {
        this.vx *= Math.pow(0.05, dt);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'sweep';
          this.stateTimer = 0.22;
          G.Audio.sfx('swingHeavy', { pitch: 0.45 });
          G.FX.Camera.kick(7);
          const box = {
            x: this.facing > 0 ? this.x + this.w - 10 : this.x - 76,
            y: this.y + 10, w: 86, h: this.h + 8
          };
          if (U.aabb(box, p)) p.hurt(this.dmg + 4, this.cx, { knock: 340, shake: 12 });
          G.FX.Particles.burst(this.cx + this.facing * 50, this.cy, 18, {
            colors: [this.cfg.aura, '#ffffff'], speedMin: 100, speedMax: 340,
            angle: this.facing > 0 ? -0.3 : Math.PI + 0.3, spread: 1.4,
            lifeMin: 0.1, lifeMax: 0.4, sizeMin: 1.4, sizeMax: 3, type: 'line'
          });
        }
      } else if (this.state === 'recover') {
        this.vx *= Math.pow(0.05, dt);
        this.stateTimer -= dt;
        if (this.stateTimer <= 0) {
          this.state = 'idle';
          const fast = this.phase >= 3 ? 0.75 : this.phase >= 2 ? 0.95 : 1.25;
          this.actionCd = fast + Math.random() * 0.5;
        }
      }

      if (this.contactCd <= 0 && !p.dead && U.aabb(this, p)) {
        p.hurt(this.dmg - 2, this.cx, { knock: 260 });
        this.contactCd = 0.8;
        if (this.state === 'dash' || this.state === 'slamAir' || this.state === 'sweep') {
          this.stateTimer = Math.max(this.stateTimer, 0.05);
        }
      }
    }

    _chooseAttack(world, p, dist) {
      const pool = ['slam', 'volley'];
      if (this.phase >= 2) pool.push('dash', 'summon');
      if (this.phase >= 3) pool.push('sweep', 'dash', 'volley');
      let choice = pool[Math.floor(Math.random() * pool.length)];
      if (dist > 320 && Math.random() < 0.6) choice = this.phase >= 2 ? 'dash' : 'volley';
      if (dist < 130 && Math.random() < 0.55) choice = 'sweep';
      if (choice === 'summon' && world.enemies.filter(e => !e.dummy && !e.dead).length >= 4) choice = 'volley';

      if (choice === 'slam') {
        this.state = 'slamWind';
        this.stateTimer = 0.72;
        G.FX.FloatText.add(this.cx, this.y - 16, '!', { color: '#ff9a6a', size: 22 });
        G.Audio.sfx('roar', { pitch: 1.1, volume: 0.5 });
      } else if (choice === 'dash') {
        this.state = 'dashWind';
        this.stateTimer = 0.62;
        G.FX.FloatText.add(this.cx, this.y - 16, '!', { color: '#ffb15c', size: 22 });
      } else if (choice === 'volley') {
        this.state = 'volleyWind';
        this.stateTimer = 0.6;
        G.Audio.sfx('ui', { pitch: 1.2, volume: 0.4 });
      } else if (choice === 'summon') {
        this.state = 'summonWind';
        this.stateTimer = 0.8;
        G.Audio.sfx('roar', { pitch: 1.8, volume: 0.4 });
      } else if (choice === 'sweep') {
        this.state = 'sweepWind';
        this.stateTimer = 0.6;
        G.Audio.sfx('swing', { pitch: 0.55, volume: 0.35 });
      }
    }

    _shockwave(world) {
      G.Audio.sfx('slam');
      G.FX.Camera.kick(18);
      G.FX.Screen.hit(0.05);
      G.FX.Screen.doFlash(this.cfg.aura, 0.2);
      for (const dir of [-1, 1]) {
        world.projectiles.push({
          x: this.cx + dir * 20, y: G.Level.GROUND_Y - 14,
          vx: dir * 360, vy: 0, r: 12, dmg: this.dmg, life: 1.6,
          color: this.cfg.aura, enemy: true, type: 'wave', ground: true
        });
      }
      G.FX.Particles.burst(this.cx, G.Level.GROUND_Y - 6, 30, {
        colors: [this.cfg.aura, this.cfg.color, '#e8dfcd'], speedMin: 80, speedMax: 380,
        angle: -Math.PI / 2, spread: 2.6, grav: 900, lifeMin: 0.2, lifeMax: 0.7,
        sizeMin: 1.4, sizeMax: 3.4, additive: false
      });
    }
    _drawBossTell(ctx, time) {
      const labels = {
        slamWind: ['SLAM', 0.72], dashWind: ['DASH', 0.62], volleyWind: ['VOLLEY', 0.6],
        summonWind: ['SUMMON', 0.8], sweepWind: ['SWEEP', 0.6]
      };
      const entry = labels[this.state];
      if (!entry) { this.tellLabel = null; return; }
      const label = entry[0];
      const total = entry[1];
      const k = U.clamp(1 - this.stateTimer / total, 0, 1);
      const pulse = 0.5 + 0.5 * Math.sin(time * 16);
      const cx = this.cx, cy = this.cy;
      this.tellLabel = label;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = this.cfg.aura;
      ctx.globalAlpha = 0.3 + 0.45 * k;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, this.w * 0.55 + k * 18 + pulse * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 0.22 + 0.35 * k;
      ctx.setLineDash([6, 8]);
      ctx.lineDashOffset = -time * 34;
      ctx.beginPath();
      ctx.arc(cx, cy, this.w * 0.7 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      ctx.save();
      ctx.textAlign = 'center';
      ctx.globalAlpha = 0.72 + 0.26 * k;
      ctx.fillStyle = this.cfg.aura;
      ctx.font = '700 12px Georgia, serif';
      ctx.fillText('!  ' + label, cx, this.y - this.h * 0.16 - 8);
      ctx.restore();
    }

    draw(ctx, time) {
      if (this.alpha <= 0) return;
      const s = this.cfg.scale || 1.3;
      const w = this.w, h = this.h;
      const flash = this.flash > 0;
      const aura = this.cfg.aura;
      const body = flash ? '#f6f2ea' : this.cfg.color;
      const pale = flash ? '#ffffff' : '#efe6d4';
      const cx = this.cx, feet = this.y + h;
      const bob = Math.sin(this.t * 1.5) * 2.2;
      const t = time + this.t * 0.4;

      ctx.save();
      ctx.globalAlpha = this.alpha;

      // ground shadow
      const sh = ctx.createRadialGradient(cx, feet, 2, cx, feet, w * 0.8);
      sh.addColorStop(0, 'rgba(0,0,0,0.5)');
      sh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(cx, feet, w * 0.8, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // aura
      const ag = ctx.createRadialGradient(cx, this.cy, 6, cx, this.cy, w * 2.4);
      ag.addColorStop(0, U.rgba(aura, 0.16 + this.phase * 0.04 + (this.transition > 0 ? 0.22 : 0)));
      ag.addColorStop(1, U.rgba(aura, 0));
      ctx.fillStyle = ag;
      ctx.fillRect(cx - w * 2.4, this.cy - w * 2.4, w * 4.8, w * 4.8);

      // telegraphs
      if (this.state === 'slamWind') {
        ctx.save();
        ctx.globalAlpha = 0.2 + Math.sin(time * 22) * 0.1;
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.ellipse(cx + this.facing * 70, G.Level.GROUND_Y, 92, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (this.state === 'dashWind') {
        ctx.save();
        ctx.globalAlpha = 0.16 + Math.sin(time * 20) * 0.08;
        const g = ctx.createLinearGradient(cx, 0, cx + this.facing * 340, 0);
        g.addColorStop(0, U.rgba(aura, 0.4));
        g.addColorStop(1, U.rgba(aura, 0));
        ctx.fillStyle = g;
        ctx.fillRect(this.facing > 0 ? cx : cx - 340, this.y + h * 0.42, 340, 7);
        ctx.restore();
      }
      if (this.state === 'volleyWind' || this.state === 'summonWind' || this.state === 'sweepWind') {
        const r = 14 + Math.sin(time * 14) * 4;
        const cg = ctx.createRadialGradient(cx + this.facing * w * 0.4, this.cy - 10, 2, cx + this.facing * w * 0.4, this.cy - 10, r * 2.6);
        cg.addColorStop(0, 'rgba(255,250,235,0.75)');
        cg.addColorStop(0.35, U.rgba(aura, 0.45));
        cg.addColorStop(1, U.rgba(aura, 0));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx + this.facing * w * 0.4, this.cy - 10, r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      this._drawBossTell(ctx, time);
      ctx.translate(cx, feet + bob);
      ctx.scale(this.facing, 1);

      // ---- hand-painted SVG warden ----
      const bossSpr = G.Sprites && G.Sprites.bossName(this.cfg.key);
      if (bossSpr && G.Sprites.has(bossSpr)) {
        ctx.restore();
        ctx.save();
        ctx.globalAlpha = this.alpha;
        const spriteH = h * 1.12;
        const spriteW = spriteH * 0.92;
        ctx.globalAlpha = this.alpha * (flash ? 0.82 : 1);
        G.Sprites.draw(ctx, bossSpr, cx, feet + bob, spriteW, spriteH, {
          flip: this.facing < 0
        });
        if (flash) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.5;
          G.Sprites.draw(ctx, bossSpr, cx, feet + bob, spriteW, spriteH, { flip: this.facing < 0 });
        }
        ctx.restore();
        return;
      }

      // ---- long robe ----
      const rg = ctx.createLinearGradient(0, -h, 0, 6);
      rg.addColorStop(0, U.mix(body, '#0b0912', 0.4));
      rg.addColorStop(0.55, U.mix(body, '#07060c', 0.72));
      rg.addColorStop(1, '#050409');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, -h * 0.9);
      ctx.quadraticCurveTo(-w * 0.62, -h * 0.45, -w * 0.5 + Math.sin(t * 1.2) * 4, 4);
      ctx.lineTo(-w * 0.26, 2);
      ctx.lineTo(-w * 0.1, 6);
      ctx.lineTo(w * 0.08, 1);
      ctx.lineTo(w * 0.3, 5);
      ctx.quadraticCurveTo(w * 0.62, -h * 0.45, w * 0.3, -h * 0.9);
      ctx.closePath();
      ctx.fill();
      // robe rim
      ctx.strokeStyle = U.rgba(aura, 0.25);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(w * 0.3, -h * 0.88);
      ctx.quadraticCurveTo(w * 0.6, -h * 0.45, w * 0.3, 4);
      ctx.stroke();
      // hem glow
      ctx.strokeStyle = U.rgba(aura, 0.18);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-w * 0.5, 2);
      ctx.quadraticCurveTo(0, 8, w * 0.5, 2);
      ctx.stroke();

      // ---- chest core ----
      const coreY = -h * 0.56;
      const coreR = (5 + Math.sin(t * 2.4) * 1.1 + this.phase * 0.7) * (s / 1.4);
      const coreG = ctx.createRadialGradient(0, coreY, 1, 0, coreY, coreR * 4);
      coreG.addColorStop(0, 'rgba(255,252,240,0.9)');
      coreG.addColorStop(0.28, U.rgba(aura, 0.5));
      coreG.addColorStop(1, U.rgba(aura, 0));
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(0, coreY, coreR * 4, 0, Math.PI * 2);
      ctx.fill();

      // ---- mantle / shoulders ----
      const mg = ctx.createLinearGradient(0, -h * 0.92, 0, -h * 0.7);
      mg.addColorStop(0, U.mix(body, '#f4e7c6', 0.16));
      mg.addColorStop(1, U.mix(body, '#07060c', 0.55));
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(-w * 0.34, -h * 0.86);
      ctx.quadraticCurveTo(-w * 0.52, -h * 0.8, -w * 0.42, -h * 0.7);
      ctx.lineTo(-w * 0.16, -h * 0.74);
      ctx.lineTo(0, -h * 0.7);
      ctx.lineTo(w * 0.16, -h * 0.74);
      ctx.lineTo(w * 0.42, -h * 0.7);
      ctx.quadraticCurveTo(w * 0.52, -h * 0.8, w * 0.34, -h * 0.86);
      ctx.closePath();
      ctx.fill();
      // collar tines
      ctx.strokeStyle = U.rgba(aura, 0.5);
      ctx.lineWidth = 1.6;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(i * w * 0.08, -h * 0.87);
        ctx.lineTo(i * w * 0.1, -h * (0.95 + (2 - Math.abs(i)) * 0.015));
        ctx.stroke();
      }
      // chest plate
      ctx.fillStyle = U.mix(body, '#0b0912', 0.25);
      ctx.beginPath();
      ctx.moveTo(-w * 0.2, -h * 0.84);
      ctx.lineTo(w * 0.2, -h * 0.84);
      ctx.lineTo(w * 0.15, -h * 0.62);
      ctx.lineTo(0, -h * 0.55);
      ctx.lineTo(-w * 0.15, -h * 0.62);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = U.rgba(aura, 0.18);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.82);
      ctx.lineTo(0, -h * 0.6);
      ctx.stroke();

      // ---- arms ----
      const sweep = this.state === 'sweep' || this.state === 'sweepWind';
      for (const sx of [-1, 1]) {
        const shoulderX = sx * w * 0.3, shoulderY = -h * 0.8;
        let handX = sx * w * 0.5, handY = -h * 0.34 + Math.sin(t * 1.4 + sx) * 3;
        if (sx > 0 && sweep) { handX = w * 0.72; handY = -h * 0.5; }
        if (sx > 0 && this.state === 'volleyWind') { handX = w * 0.5; handY = -h * 0.58; }
        ctx.strokeStyle = U.mix(body, '#07060c', 0.4);
        ctx.lineWidth = w * 0.075;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);
        ctx.quadraticCurveTo(sx * w * 0.54, -h * 0.62, handX, handY);
        ctx.stroke();
        // pale claws
        ctx.strokeStyle = U.rgba('#f4e7c6', 0.35);
        ctx.lineWidth = 1.2;
        for (let c = 0; c < 3; c++) {
          ctx.beginPath();
          ctx.moveTo(handX, handY);
          ctx.lineTo(handX + sx * (5 + c * 2.4), handY + 7 + c * 1.6);
          ctx.stroke();
        }
      }

      // ---- spectral greatsword ----
      ctx.save();
      ctx.translate(w * 0.66, -h * 0.42);
      const sa = this.state === 'sweep' ? -0.2 : this.state === 'sweepWind' ? -1.85 : -0.95;
      ctx.rotate(sa);
      const bladeH = h * 0.95;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sg = ctx.createLinearGradient(0, 0, 0, -bladeH);
      sg.addColorStop(0, U.rgba(aura, 0.1));
      sg.addColorStop(0.5, U.rgba(aura, 0.38));
      sg.addColorStop(1, 'rgba(255,250,235,0.55)');
      ctx.strokeStyle = sg;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -bladeH);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,250,238,0.8)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(0, 2);
      ctx.lineTo(0, -bladeH + 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(24,16,22,0.95)';
      ctx.fillRect(-6, -2, 12, 5);
      ctx.fillStyle = U.rgba(aura, 0.9);
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // ---- head / mask ----
      const hy = -h * 0.99;
      // hood
      ctx.fillStyle = '#0d0a12';
      ctx.beginPath();
      ctx.ellipse(0, hy + h * 0.055, w * 0.24, h * 0.115, 0, 0, Math.PI * 2);
      ctx.fill();
      // pale mask
      ctx.fillStyle = pale;
      ctx.beginPath();
      ctx.ellipse(0, hy, w * 0.145, h * 0.088, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0b0810';
      ctx.beginPath();
      ctx.ellipse(-w * 0.045, hy + 1, w * 0.026, h * 0.038, 0, 0, Math.PI * 2);
      ctx.ellipse(w * 0.055, hy + 1, w * 0.026, h * 0.038, 0, 0, Math.PI * 2);
      ctx.fill();
      // mask rim
      ctx.strokeStyle = 'rgba(255,248,232,0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, hy, w * 0.145, h * 0.088, 0, Math.PI * 1.05, Math.PI * 1.9);
      ctx.stroke();
      // crown of thin tines
      ctx.strokeStyle = U.rgba(aura, 0.75);
      ctx.lineWidth = 1.7;
      for (let i = -3; i <= 3; i++) {
        const px = i * w * 0.055;
        const hh = h * (0.055 + (3 - Math.abs(i)) * 0.022);
        ctx.beginPath();
        ctx.moveTo(px, hy - h * 0.07);
        ctx.lineTo(px + i * 1.2, hy - h * 0.07 - hh);
        ctx.stroke();
      }
      ctx.fillStyle = U.rgba(aura, 0.8);
      ctx.beginPath();
      ctx.arc(0, hy - h * 0.02, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // sweep arc
      if (this.state === 'sweep') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = U.rgba(aura, 0.55);
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(0, -h * 0.5, w * 1.05, -0.95, 0.85);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  const Projectiles = {
    update(list, dt, world) {
      const p = world.player;
      for (let i = list.length - 1; i >= 0; i--) {
        const pr = list[i];
        pr.life -= dt;
        if (pr.type === 'orb' && pr.homing && p && !p.dead) {
          const ang = Math.atan2(p.cy - pr.y, p.cx - pr.x);
          const cur = Math.atan2(pr.vy, pr.vx);
          let diff = ang - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const turn = Math.max(-pr.homing * dt * 2.2, Math.min(pr.homing * dt * 2.2, diff));
          const sp = Math.hypot(pr.vx, pr.vy);
          pr.vx = Math.cos(cur + turn) * sp;
          pr.vy = Math.sin(cur + turn) * sp;
        }
        if (pr.type === 'wave') pr.y = G.Level.GROUND_Y - 12;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;

        if (pr.type === 'wave' && Math.random() < 0.5) {
          G.FX.Particles.spawn({
            x: pr.x, y: pr.y + 8, vx: -pr.vx * 0.1, vy: -60 - Math.random() * 60,
            life: 0.4, size: 3, endSize: 0, color: pr.color, alpha: 0.6
          });
        }
        if (pr.type === 'orb' && Math.random() < 0.4) {
          G.FX.Particles.spawn({
            x: pr.x, y: pr.y, vx: 0, vy: 0, life: 0.35, size: pr.r * 0.7,
            endSize: 0, color: pr.color, alpha: 0.4
          });
        }

        let hit = false;
        if (pr.enemy && p && !p.dead) {
          if (U.circleRect(pr.x, pr.y, pr.r, p.x + 2, p.y + 2, p.w - 4, p.h - 4)) {
            if (p.invuln <= 0) p.hurt(pr.dmg, pr.x, { shake: 6 });
            hit = true;
          }
        }
        for (const s of world.solids) {
          if (U.circleRect(pr.x, pr.y, pr.r * 0.8, s.x, s.y, s.w, s.h)) {
            if (pr.type !== 'wave') hit = true;
          }
        }
        if (hit || pr.life <= 0) {
          if (hit && pr.type !== 'arrow') {
            G.FX.Particles.burst(pr.x, pr.y, 8, {
              colors: [pr.color, '#ffffff'], speedMin: 30, speedMax: 160,
              lifeMin: 0.1, lifeMax: 0.35, sizeMin: 1, sizeMax: 2.6
            });
          }
          list.splice(i, 1);
        }
      }
    },

    draw(list, ctx, time) {
      for (const pr of list) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        if (pr.type === 'arrow') {
          const ang = Math.atan2(pr.vy, pr.vx);
          ctx.translate(pr.x, pr.y);
          ctx.rotate(ang);
          ctx.globalAlpha = 0.32;
          ctx.strokeStyle = pr.color;
          ctx.lineWidth = 4.5;
          ctx.beginPath();
          ctx.moveTo(-34, 0);
          ctx.lineTo(-2, 0);
          ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.strokeStyle = pr.color;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(-18, 0);
          ctx.lineTo(9, 0);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(14, 0); ctx.lineTo(6, -3.4); ctx.lineTo(6, 3.4);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.75)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          ctx.moveTo(-7, 0); ctx.lineTo(-12, -4);
          ctx.moveTo(-7, 0); ctx.lineTo(-12, 4);
          ctx.stroke();
        } else if (pr.type === 'wave') {
          const hgt = 22 + Math.sin(time * 20 + pr.x * 0.1) * 5;
          const g = ctx.createLinearGradient(0, pr.y - hgt, 0, pr.y + 14);
          g.addColorStop(0, U.rgba(pr.color, 0));
          g.addColorStop(0.5, U.rgba(pr.color, 0.8));
          g.addColorStop(1, U.rgba(pr.color, 0.2));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(pr.x - 20, pr.y + 12);
          ctx.quadraticCurveTo(pr.x, pr.y - hgt, pr.x + 20, pr.y + 12);
          ctx.closePath();
          ctx.fill();
        } else {
          const g = ctx.createRadialGradient(pr.x, pr.y, 1, pr.x, pr.y, pr.r * 2.4);
          g.addColorStop(0, 'rgba(255,255,255,0.95)');
          g.addColorStop(0.35, U.rgba(pr.color, 0.8));
          g.addColorStop(1, U.rgba(pr.color, 0));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.9)';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, pr.r * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  };

  G.Enemy = Enemy;
  G.Boss = Boss;
  G.Projectiles = Projectiles;
})(window.G);

