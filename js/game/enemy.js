/* Enemies, projectiles, and the dungeon wardens. */
(function (G) {
  'use strict';
  const U = G.U;

  const TYPES = {
    wraith: { hp: 46, w: 24, h: 38, speed: 58, dmg: 12, color: '#b9a6e0', behavior: 'lunge' },
    hound:  { hp: 54, w: 36, h: 24, speed: 130, dmg: 14, color: '#c96a3f', behavior: 'charge' },
    archer: { hp: 36, w: 20, h: 36, speed: 46, dmg: 11, color: '#8fb3c9', behavior: 'shoot' },
    watcher:{ hp: 32, w: 28, h: 28, speed: 40, dmg: 10, color: '#cbb6ff', behavior: 'orb' }
  };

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
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    hurt(dmg, fromX, opts) {
      if (this.dead) return;
      opts = opts || {};
      this.health -= dmg;
      this.flash = 0.14;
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
      const dir = dx > 0 ? 1 : -1;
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
            this.stateTimer = 0.42;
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
            this.stateTimer = 0.36;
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
          this.stateTimer = 0.55;
          this.attackCd = 2.3;
          G.Audio.sfx('ui', { pitch: 0.9 });
        }
        if (this.state === 'aim' && this.stateTimer <= 0) {
          this.state = 'idle';
          const sx = this.cx + dir * 12, sy = this.cy - 4;
          const ang = Math.atan2(p.cy - sy, p.cx - sx);
          world.projectiles.push({
            x: sx, y: sy, vx: Math.cos(ang) * 330, vy: Math.sin(ang) * 330,
            r: 4, dmg: this.dmg, life: 3, color: '#cfe3ee', enemy: true, type: 'arrow'
          });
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
            this.stateTimer = 0.5;
          }
        } else {
          this.vx = U.approach(this.vx, 0, 80 * dt);
        }
        if (this.state === 'cast' && this.stateTimer <= 0) {
          this.state = 'idle';
          world.projectiles.push({
            x: this.cx, y: this.cy, vx: dir * 130, vy: 0,
            r: 7, dmg: this.dmg, life: 4.2, color: '#cbb6ff', enemy: true,
            type: 'orb', homing: 0.9, target: p
          });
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
    draw(ctx, time) {
      const alpha = this.dead ? Math.max(0, 1 - this.deadTimer * 2) : 1;
      if (alpha <= 0) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const flash = this.flash > 0;
      ctx.translate(this.cx, this.y + this.h);
      ctx.scale(this.facing, 1);

      if (this.type === 'wraith') {
        const bob = Math.sin(this.t * 2.2) * 3;
        const g = ctx.createLinearGradient(0, -this.h + bob, 0, 4);
        g.addColorStop(0, flash ? '#ffffff' : U.mix(this.cfg.color, '#ffffff', 0.15));
        g.addColorStop(0.5, flash ? '#ffffff' : this.cfg.color);
        g.addColorStop(1, 'rgba(10,8,16,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-9, -this.h + 8 + bob);
        ctx.quadraticCurveTo(-14, -this.h * 0.5 + bob, -6 + Math.sin(time * 3) * 2, 4);
        ctx.quadraticCurveTo(0, -2, 6 + Math.sin(time * 3 + 1) * 2, 4);
        ctx.quadraticCurveTo(14, -this.h * 0.5 + bob, 9, -this.h + 8 + bob);
        ctx.quadraticCurveTo(0, -this.h + bob, -9, -this.h + 8 + bob);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = flash ? '#ffffff' : 'rgba(18,14,26,0.95)';
        ctx.beginPath();
        ctx.arc(0, -this.h + 10 + bob, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = flash ? '#ffffff' : '#ffdf9a';
        ctx.beginPath();
        ctx.arc(-3, -this.h + 10 + bob, 1.5, 0, Math.PI * 2);
        ctx.arc(3, -this.h + 10 + bob, 1.5, 0, Math.PI * 2);
        ctx.fill();
        if (this.state === 'windup') {
          ctx.strokeStyle = 'rgba(255,220,140,0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(0, -this.h + 10 + bob, 15 + Math.sin(time * 30) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (this.type === 'hound') {
        const run = Math.sin(time * 18 + this.t * 4) * 2;
        ctx.fillStyle = flash ? '#ffffff' : '#1c1310';
        ctx.beginPath();
        ctx.ellipse(0, -12, 17, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = flash ? '#ffffff' : '#120c0a';
        ctx.lineWidth = 3;
        for (const lx of [-9, -3, 5, 11]) {
          ctx.beginPath();
          ctx.moveTo(lx, -8);
          ctx.lineTo(lx + run * (lx % 2 === 0 ? 1 : -1), 0);
          ctx.stroke();
        }
        ctx.fillStyle = flash ? '#ffffff' : '#241814';
        ctx.beginPath();
        ctx.moveTo(10, -20);
        ctx.lineTo(22, -14);
        ctx.lineTo(20, -6);
        ctx.lineTo(8, -8);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = flash ? '#ffffff' : '#ff8a3d';
        ctx.beginPath();
        ctx.arc(16, -14, 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,120,50,0.7)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-8, -16); ctx.lineTo(-2, -12); ctx.lineTo(2, -16);
        ctx.stroke();
        if (this.state === 'windup') {
          ctx.fillStyle = 'rgba(255,120,40,0.25)';
          ctx.beginPath();
          ctx.ellipse(0, -10, 24, 14, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (this.type === 'archer') {
        ctx.fillStyle = flash ? '#ffffff' : '#232026';
        ctx.fillRect(-6, -30, 12, 22);
        ctx.fillStyle = flash ? '#ffffff' : '#d8d2c2';
        ctx.beginPath();
        ctx.arc(0, -34, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#120f14';
        ctx.beginPath();
        ctx.arc(2, -35, 1.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = flash ? '#ffffff' : '#8a6b32';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(10, -24, 12, -1.2, 1.2);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(232,223,205,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(14, -34);
        ctx.lineTo(this.state === 'aim' ? 7 : 12, -24);
        ctx.lineTo(14, -14);
        ctx.stroke();
        if (this.state === 'aim') {
          ctx.fillStyle = 'rgba(255,240,200,0.8)';
          ctx.beginPath();
          ctx.arc(10, -24, 2, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (this.type === 'watcher') {
        const bob = Math.sin(this.t * 2.6) * 2;
        const g = ctx.createRadialGradient(0, -14 + bob, 2, 0, -14 + bob, 20);
        g.addColorStop(0, flash ? '#ffffff' : 'rgba(203,182,255,0.9)');
        g.addColorStop(0.5, flash ? '#ffffff' : 'rgba(120,90,180,0.45)');
        g.addColorStop(1, 'rgba(60,40,100,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, -14 + bob, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = flash ? '#fff' : '#0d0a14';
        ctx.beginPath();
        ctx.ellipse(0, -14 + bob, 9, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = flash ? '#fff' : '#e8d8ff';
        ctx.beginPath();
        ctx.ellipse(2, -14 + bob, 4.4, 6.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#2a1e44';
        ctx.beginPath();
        ctx.arc(2, -14 + bob, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(120,90,180,0.6)';
        ctx.lineWidth = 1.4;
        for (let i = 0; i < 5; i++) {
          ctx.beginPath();
          ctx.moveTo((i - 2) * 4, -4 + bob);
          ctx.quadraticCurveTo((i - 2) * 7, 6 + Math.sin(time * 3 + i) * 3, (i - 2) * 10, 12);
          ctx.stroke();
        }
      }
      ctx.restore();

      if (this.state === 'windup' && this.type !== 'archer') {
        ctx.save();
        ctx.globalAlpha = 0.35 + Math.sin(time * 30) * 0.15;
        ctx.strokeStyle = '#ffdf9a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(this.cx, this.cy, this.w * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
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
      if (choice === 'summon' && world.enemies.length >= 4) choice = 'volley';

      if (choice === 'slam') {
        this.state = 'slamWind';
        this.stateTimer = 0.55;
        G.FX.FloatText.add(this.cx, this.y - 16, '!', { color: '#ff9a6a', size: 22 });
        G.Audio.sfx('roar', { pitch: 1.1, volume: 0.5 });
      } else if (choice === 'dash') {
        this.state = 'dashWind';
        this.stateTimer = 0.42;
        G.FX.FloatText.add(this.cx, this.y - 16, '!', { color: '#ffb15c', size: 22 });
      } else if (choice === 'volley') {
        this.state = 'volleyWind';
        this.stateTimer = 0.38;
      } else if (choice === 'summon') {
        this.state = 'summonWind';
        this.stateTimer = 0.6;
        G.Audio.sfx('roar', { pitch: 1.8, volume: 0.4 });
      } else if (choice === 'sweep') {
        this.state = 'sweepWind';
        this.stateTimer = 0.38;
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
    draw(ctx, time) {
      if (this.alpha <= 0) return;
      const s = this.cfg.scale || 1.3;
      const w = this.w, h = this.h;
      const flash = this.flash > 0;
      const aura = this.cfg.aura;
      const body = flash ? '#ffffff' : this.cfg.color;
      const ph = this.phase;
      const cx = this.cx, feet = this.y + h;
      const bob = Math.sin(this.t * 1.7) * 2.4;

      ctx.save();
      ctx.globalAlpha = this.alpha;

      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.ellipse(cx, feet, w * 0.6, 8, 0, 0, Math.PI * 2);
      ctx.fill();

      const ag = ctx.createRadialGradient(cx, this.cy, 6, cx, this.cy, w * 2.0);
      ag.addColorStop(0, U.rgba(aura, 0.18 + ph * 0.05 + (this.transition > 0 ? 0.25 : 0)));
      ag.addColorStop(1, U.rgba(aura, 0));
      ctx.fillStyle = ag;
      ctx.fillRect(cx - w * 2, this.cy - w * 2, w * 4, w * 4);

      if (this.state === 'slamWind') {
        ctx.save();
        ctx.globalAlpha = 0.25 + Math.sin(time * 26) * 0.12;
        ctx.fillStyle = '#ff8a4a';
        ctx.beginPath();
        ctx.ellipse(cx + this.facing * 70, G.Level.GROUND_Y, 90, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      if (this.state === 'dashWind') {
        ctx.save();
        ctx.globalAlpha = 0.2 + Math.sin(time * 22) * 0.1;
        ctx.fillStyle = aura;
        ctx.fillRect(cx, this.y + h * 0.4, this.facing * 300, 10);
        ctx.restore();
      }
      if (this.state === 'volleyWind' || this.state === 'summonWind' || this.state === 'sweepWind') {
        const r = 14 + Math.sin(time * 16) * 4;
        const cg = ctx.createRadialGradient(cx, this.cy - 18, 2, cx, this.cy - 18, r * 2.4);
        cg.addColorStop(0, U.rgba('#ffffff', 0.8));
        cg.addColorStop(0.4, U.rgba(aura, 0.5));
        cg.addColorStop(1, U.rgba(aura, 0));
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(cx, this.cy - 18, r * 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.translate(cx, feet);
      ctx.scale(this.facing, 1);
      ctx.translate(0, bob);

      // cape
      const cg2 = ctx.createLinearGradient(0, -h, 0, 0);
      cg2.addColorStop(0, U.mix(body, '#000000', 0.55));
      cg2.addColorStop(0.6, U.mix(body, '#000000', 0.78));
      cg2.addColorStop(1, 'rgba(6,4,8,0.15)');
      ctx.fillStyle = cg2;
      ctx.beginPath();
      ctx.moveTo(-w * 0.28, -h * 0.94);
      ctx.quadraticCurveTo(-w * 0.72, -h * 0.55, -w * 0.55 + Math.sin(time * 1.6) * 6, 2);
      ctx.lineTo(-w * 0.16, -h * 0.1);
      ctx.lineTo(0, 4);
      ctx.lineTo(w * 0.2, -h * 0.08);
      ctx.lineTo(w * 0.56 + Math.sin(time * 1.6 + 1) * 6, 2);
      ctx.quadraticCurveTo(w * 0.72, -h * 0.55, w * 0.28, -h * 0.94);
      ctx.closePath();
      ctx.fill();

      // torso
      const tg = ctx.createLinearGradient(-w * 0.3, -h * 0.9, w * 0.3, -h * 0.4);
      tg.addColorStop(0, U.mix(body, '#0b0709', 0.35));
      tg.addColorStop(0.55, U.mix(body, '#000000', 0.45));
      tg.addColorStop(1, '#0b0709');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(-w * 0.26, -h * 0.9);
      ctx.lineTo(w * 0.26, -h * 0.9);
      ctx.lineTo(w * 0.32, -h * 0.46);
      ctx.lineTo(w * 0.1, -h * 0.3);
      ctx.lineTo(-w * 0.1, -h * 0.3);
      ctx.lineTo(-w * 0.32, -h * 0.46);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = U.rgba('#0b0709', 0.55);
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const ry = -h * (0.82 - i * 0.1);
        ctx.beginPath();
        ctx.moveTo(-w * 0.24, ry);
        ctx.quadraticCurveTo(0, ry + 7, w * 0.24, ry);
        ctx.stroke();
      }
      const coreY = -h * 0.58;
      const coreR = (6 + Math.sin(time * 3) * 1.2 + ph) * (s / 1.3);
      const coreG = ctx.createRadialGradient(0, coreY, 1, 0, coreY, coreR * 2.2);
      coreG.addColorStop(0, 'rgba(255,255,255,0.9)');
      coreG.addColorStop(0.3, U.rgba(aura, 0.55));
      coreG.addColorStop(1, U.rgba(aura, 0));
      ctx.fillStyle = coreG;
      ctx.beginPath();
      ctx.arc(0, coreY, coreR * 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffaf0';
      ctx.beginPath();
      ctx.arc(0, coreY, coreR * 0.5, 0, Math.PI * 2);
      ctx.fill();
      // pauldrons
      ctx.fillStyle = U.mix(body, '#000000', 0.3);
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(sx * w * 0.3, -h * 0.88, w * 0.15, h * 0.06, sx * 0.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = U.mix(body, '#ffffff', 0.2);
      for (const sx of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(sx * w * 0.3, -h * 0.94);
        ctx.lineTo(sx * w * 0.42, -h * 1.06);
        ctx.lineTo(sx * w * 0.36, -h * 0.9);
        ctx.closePath();
        ctx.fill();
      }

      // arms
      const swing = this.state === 'sweep' || this.state === 'sweepWind';
      for (const sx of [-1, 1]) {
        const shoulderX = sx * w * 0.3, shoulderY = -h * 0.84;
        let handX = sx * w * 0.52, handY = -h * 0.38 + Math.sin(time * 2 + sx) * 4;
        if (sx > 0 && swing) { handX = w * 0.78; handY = -h * 0.55; }
        if (sx > 0 && this.state === 'volleyWind') { handX = w * 0.5; handY = -h * 0.62; }
        ctx.strokeStyle = U.mix(body, '#000000', 0.15);
        ctx.lineWidth = w * 0.09;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(shoulderX, shoulderY);
        ctx.quadraticCurveTo(sx * w * 0.58, -h * 0.66, handX, handY);
        ctx.stroke();
        ctx.strokeStyle = U.rgba(aura, 0.75);
        ctx.lineWidth = 2;
        for (let c = 0; c < 3; c++) {
          ctx.beginPath();
          ctx.moveTo(handX, handY);
          ctx.lineTo(handX + sx * (6 + c * 3), handY + 8 + c * 2);
          ctx.stroke();
        }
      }

      // spectral greatsword
      ctx.save();
      ctx.translate(w * 0.72, -h * 0.44);
      const swingAng = this.state === 'sweep' ? -0.1 : this.state === 'sweepWind' ? -1.9 : -0.78;
      ctx.rotate(swingAng);
      const bladeH = h * 1.02;
      const sg = ctx.createLinearGradient(0, 0, 0, -bladeH);
      sg.addColorStop(0, U.rgba(aura, 0.12));
      sg.addColorStop(0.45, U.rgba(aura, 0.6));
      sg.addColorStop(0.9, 'rgba(255,255,255,0.85)');
      sg.addColorStop(1, 'rgba(255,255,255,0.1)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.lineTo(4, -8);
      ctx.lineTo(2.5, -bladeH);
      ctx.lineTo(0, -bladeH - 14);
      ctx.lineTo(-2.5, -bladeH);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(18,12,16,0.95)';
      ctx.fillRect(-11, -9, 22, 6);
      ctx.fillStyle = U.rgba(aura, 0.9);
      ctx.beginPath();
      ctx.arc(0, -6, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // head
      const hy = -h * 0.99;
      // hood / collar
      ctx.fillStyle = U.mix(body, '#0b0709', 0.55);
      ctx.beginPath();
      ctx.ellipse(0, hy + h * 0.09, w * 0.3, h * 0.08, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#100b12';
      ctx.beginPath();
      ctx.ellipse(0, hy, w * 0.19, h * 0.125, 0, 0, Math.PI * 2);
      ctx.fill();
      // inside of the hood
      ctx.fillStyle = flash ? '#ffffff' : '#050305';
      ctx.beginPath();
      ctx.ellipse(2, hy + 2, w * 0.15, h * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      // burning eyes
      const eyeGlow = ctx.createRadialGradient(0, hy, 1, 0, hy, w * 0.24);
      eyeGlow.addColorStop(0, U.rgba(aura, 0.5));
      eyeGlow.addColorStop(1, U.rgba(aura, 0));
      ctx.fillStyle = eyeGlow;
      ctx.beginPath();
      ctx.arc(0, hy, w * 0.24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = flash ? '#ffffff' : '#fff4d8';
      ctx.beginPath();
      ctx.ellipse(-w * 0.06, hy + 1, w * 0.028, h * 0.018, 0, 0, Math.PI * 2);
      ctx.ellipse(w * 0.08, hy + 1, w * 0.028, h * 0.018, 0, 0, Math.PI * 2);
      ctx.fill();
      // crown of horns
      ctx.fillStyle = U.mix(body, '#ffe8b0', 0.3);
      ctx.beginPath();
      ctx.moveTo(-w * 0.22, hy - h * 0.1);
      for (let i = 0; i < 5; i++) {
        const px = -w * 0.22 + i * w * 0.11;
        ctx.lineTo(px + w * 0.055, hy - h * (i % 2 === 0 ? 0.26 : 0.17));
        ctx.lineTo(px + w * 0.11, hy - h * 0.1);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = U.rgba(aura, 0.6);
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = U.rgba(aura, 0.9);
      ctx.beginPath();
      ctx.arc(0, hy - h * 0.075, 3.2, 0, Math.PI * 2);
      ctx.fill();

      if (this.state === 'sweep') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = U.rgba(aura, 0.7);
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(0, -h * 0.55, w * 0.95, -0.9, 0.8);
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
          ctx.strokeStyle = pr.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(-14, 0);
          ctx.lineTo(8, 0);
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.moveTo(12, 0); ctx.lineTo(6, -3); ctx.lineTo(6, 3);
          ctx.closePath();
          ctx.fill();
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

