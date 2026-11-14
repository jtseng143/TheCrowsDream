/* Runtime world: entities, combat resolution, camera, lighting, ambience. */
(function (G) {
  'use strict';
  const U = G.U;

  class World {
    constructor(dungeonId, opts) {
      opts = opts || {};
      this.dungeonId = dungeonId;
      this.ngPlus = !!opts.ngPlus;
      this.mode = opts.mode || 'first';
      this.isVillage = dungeonId === 'village';
      this.level = G.Level.build(dungeonId, { ngPlus: this.ngPlus, mode: this.mode });
      this.dungeonIndex = this.isVillage ? 4 : Math.max(0, G.Dungeons.order.indexOf(dungeonId));
      this.time = 0;
      this.frozen = false;
      this.inputEnabled = true;
      this.enemies = [];
      this.projectiles = [];
      this.boss = null;
      this.bossDefeated = false;
      this.bossStarted = false;
      this.bossReported = false;
      this.ambientTimer = 0;
      this.hitSet = {};
      this.attackSerial = -1;
      this.lastShrine = 0;
      this.deathHandled = false;
      this.altarPrompt = false;
      this.prompt = '';
      this.onEvent = opts.onEvent || function () {};
      this.isNGpickup = opts.mode === 'legacy';

      const maxHP = opts.maxHealth || 100;
      this.player = new G.Player(this.level.spawn.x, this.level.spawn.y, opts.items || [], {
        ngPlus: this.ngPlus, maxHealth: maxHP
      });
      this.player.heals = this.player.maxHeals;

      for (const s of this.level.enemySpawns) this.enemies.push(new G.Enemy(s, this));
      if (this.level.bossSpawn) {
        this.boss = new G.Boss(this.level.dungeon.boss, this, this.level.bossSpawn.x, this.level.bossSpawn.y);
      }
      if (this.level.altar) {
        this.level.altar.relic = null;
        if (this.mode === 'legacy' && opts.relicItem) {
          this.level.altar.relic = G.Items.get(opts.relicItem);
        }
      }

      this.refreshSolids();
      G.FX.Camera.reset(this.player.cx, this.player.cy, this.level.width, this.level.height);
      G.FX.Particles.clear();
      G.FX.FloatText.clear();
      this.level.shrines[0] && (this.level.shrines[0].active = true);
      G.Audio.playMusic(this.isVillage ? 'village' : this.level.dungeon.track);
    }

    refreshSolids() {
      const arr = this.level.platforms.slice();
      if (this.level.gate && this.level.gate.closed) {
        arr.push({ x: this.level.gate.x, y: 0, w: this.level.gate.w, h: G.Level.GROUND_Y, gate: true });
      }
      this.solids = arr;
    }

    chamberAt(x) {
      for (const c of this.level.chambers) {
        if (x >= c.start && x < c.end) return c;
      }
      return this.level.chambers[this.level.chambers.length - 1] || null;
    }

    spawnAdds(boss, n) {
      const types = this.level.dungeon.enemyTypes.length ? this.level.dungeon.enemyTypes : ['wraith'];
      const a = this.level.bossArena;
      for (let i = 0; i < n; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const x = U.clamp(boss.cx + side * 150, a.x + 40, a.x + a.w - 60);
        const e = new G.Enemy({ x, y: G.Level.GROUND_Y - 50, type: types[i % types.length] }, this);
        this.enemies.push(e);
        G.FX.Particles.burst(x, G.Level.GROUND_Y - 40, 20, {
          colors: [boss.cfg.aura, '#2a1e44'], speedMin: 40, speedMax: 200,
          lifeMin: 0.3, lifeMax: 0.8, sizeMin: 1.4, sizeMax: 3
        });
      }
    }

    update(dt) {
      this.time += dt;
      const p = this.player;
      const lvl = this.level;
      lvl.time = this.time;
      G.Input.enabled = this.inputEnabled;

      this.ambientTimer -= dt;
      if (this.ambientTimer <= 0) {
        this.ambientTimer = 0.07;
        this.spawnAmbient();
      }

      if (lvl.gate && !this.bossStarted && !this.bossDefeated && p.cx > lvl.gate.x + 26) {
        this.bossStarted = true;
        lvl.gate.closed = true;
        this.refreshSolids();
        p.bossLock = { minX: lvl.gate.x + 6, maxX: lvl.width - 24 };
        G.Audio.playMusic('boss');
        G.Audio.sfx('roar', { pitch: 0.9 });
        G.FX.Camera.kick(10);
        G.FX.Screen.doFlash('#000000', 0.25);
        if (this.boss) {
          this.boss.intro = 1.7;
          this.boss.state = 'idle';
          this.boss.actionCd = 1.1;
        }
        this.onEvent({ type: 'bossStart', boss: this.boss });
      }
      if (lvl.gate) {
        lvl.gate.anim = U.damp(lvl.gate.anim, lvl.gate.closed ? 1 : 0, 6, dt);
      }

      p.update(dt, this);
      for (const e of this.enemies) e.update(dt, this);
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        if (this.enemies[i].dead && !this.enemies[i].dummy && this.enemies[i].deadTimer > 1.4) this.enemies.splice(i, 1);
      }
      G.Projectiles.update(this.projectiles, dt, this);
      if (this.boss) this.boss.update(dt, this);
      this.resolveAttack();
      this.updateInteractions(dt);

      if (this.boss && this.boss.dead && !this.bossReported) {
        this.bossReported = true;
        this.bossDefeated = true;
        if (lvl.altar) lvl.altar.ready = true;
        lvl.gate.closed = false;
        this.refreshSolids();
        p.bossLock = null;
        G.Audio.playMusic(this.isVillage ? 'village' : lvl.dungeon.track);
        this.bossTimer = 1.1;
      }
      if (this.bossTimer > 0) {
        this.bossTimer -= dt;
        if (this.bossTimer <= 0) this.onEvent({ type: 'bossDefeated' });
      }

      if (p.dead && p.deathTimer > 0.9 && !this.deathHandled) {
        this.deathHandled = true;
        this.onEvent({ type: 'playerDeath' });
      }

      const cam = G.FX.Camera;
      if (lvl.bossArena && this.bossStarted && !this.bossDefeated && !this.bossDefeated) {
        const a = lvl.bossArena;
        cam.bounds.w = a.w + 300;
        cam.bounds.h = lvl.height;
        cam.follow(p, dt, {});
        cam.x = U.clamp(cam.x, a.x - 40, a.x + a.w - 960 + 80);
        if (a.w < 960) cam.x = a.x + a.w / 2 - 480;
      } else {
        cam.bounds.w = lvl.width;
        cam.bounds.h = lvl.height;
        cam.follow(p, dt, { yOffset: 20 });
      }
      G.FX.Screen.update(dt);
      G.FX.Particles.update(dt);
      G.FX.FloatText.update(dt);
    }
    updateInteractions(dt) {
      const p = this.player;
      const lvl = this.level;
      for (let i = 0; i < lvl.shrines.length; i++) {
        const s = lvl.shrines[i];
        if (!s.active && Math.abs(p.cx - s.x) < 52 && Math.abs((p.y + p.h) - s.y) < 80) {
          s.active = true;
          this.lastShrine = i;
          p.health = p.maxHealth;
          p.heals = p.maxHeals;
          p.stamina = p.maxStamina;
          G.Audio.sfx('relic', { volume: 0.4 });
          G.FX.Particles.burst(s.x, s.y - 46, 26, {
            colors: [lvl.dungeon.theme.glow, '#ffffff'], speedMin: 20, speedMax: 140,
            angle: -Math.PI / 2, spread: 2, lifeMin: 0.3, lifeMax: 1, sizeMin: 1, sizeMax: 2.6
          });
          G.FX.FloatText.add(s.x, s.y - 66, 'THE FLAME TAKES', {
            color: lvl.dungeon.theme.glow, size: 12, life: 1.8
          });
          this.onEvent({ type: 'shrine', index: i });
        }
        if (s.active) s.lit = Math.min(1, s.lit + dt * 2);
      }

      this.altarPrompt = false;
      this.prompt = '';

      // story whispers, tied to distance travelled
      for (const w of lvl.whispers) {
        if (!w.fired && p.cx > w.x) {
          w.fired = true;
          this.onEvent({ type: 'whisper', text: w.text });
        }
      }

      // memory wisps: touch to remember
      for (const m of lvl.memories) {
        if (m.taken) continue;
        if (m.requiresBoss && !this.bossDefeated) continue;
        if (Math.abs(p.cx - m.x) < 48 && Math.abs(p.cy - m.y) < 100) {
          m.taken = true;
          this.frozen = true;
          this.inputEnabled = false;
          this.onEvent({ type: 'memory', memory: m.story });
          break;
        }
      }

      const a = lvl.altar;
      if (a && a.ready) {
        const near = Math.abs(p.cx - a.x) < 70 && p.onGround;
        if (near) {
          if (this.isNGpickup && a.relic && !a.taken) {
            this.altarPrompt = true;
            this.prompt = 'E — take up ' + a.relic.name;
            if (G.Input.justPressed('interact')) this.collectRelic();
          } else if (!this.isNGpickup && !a.done) {
            this.altarPrompt = true;
            this.prompt = 'E — leave something behind';
            if (G.Input.justPressed('interact')) {
              a.done = true;
              this.onEvent({ type: 'altar' });
            }
          }
        }
      }

      if (lvl.exit && p.cx > lvl.exit.x && !this.exitFired) {
        this.exitFired = true;
        this.onEvent({ type: 'villageEnd' });
      }
    }

    resolveAttack() {
      const p = this.player;
      if (p.attackSerial !== this.attackSerial) {
        this.attackSerial = p.attackSerial;
        this.hitSet = {};
      }
      const box = p.attackBox();
      if (!box) return;
      let hitAny = false;
      const targets = this.enemies.slice();
      if (this.boss && !this.boss.dead) targets.push(this.boss);
      for (const e of targets) {
        if (e.dead) continue;
        const key = (e.cfg ? e.cfg.key : e.type) + ':' + Math.round(e.x / 8);
        if (this.hitSet[key]) continue;
        if (!U.aabb(box, e)) continue;
        this.hitSet[key] = true;
        hitAny = true;
        const crit = box.index === 2;
        e.hurt(box.dmg, p.cx, { crit, knock: box.knock, stun: crit ? 0.4 : 0.2 });
        if (e === this.boss) {
          G.FX.Screen.hit(0.055);
          G.FX.Camera.kick(crit ? 9 : 4);
        } else {
          G.FX.Screen.hit(0.035);
          G.FX.Camera.kick(crit ? 5 : 2.5);
        }
      }
      if (hitAny) {
        G.Audio.sfx('hit', { pitch: box.index === 2 ? 0.6 : 1 });
        if (box.index === 2) G.Audio.sfx('crit', { volume: 0.5 });
      }
    }

    collectRelic() {
      const a = this.level.altar;
      if (!a || !a.relic || a.taken) return;
      a.taken = true;
      this.player.items.push(a.relic.id);
      this.player.refresh();
      this.player.heals = this.player.maxHeals;
      G.Audio.sfx('relic');
      G.FX.Screen.doFlash(a.relic.color, 0.2);
      G.FX.Camera.kick(5);
      G.FX.Particles.burst(a.x, a.y - 80, 40, {
        colors: [a.relic.color, '#ffffff'], speedMin: 30, speedMax: 220,
        lifeMin: 0.4, lifeMax: 1.4, sizeMin: 1.2, sizeMax: 3
      });
      this.onEvent({ type: 'relicTaken', item: a.relic });
    }

    spawnAmbient() {
      if (Math.random() > 0.6) return;
      const cam = G.FX.Camera;
      const th = this.level.dungeon.theme;
      const kind = th.particle;
      const x = cam.x + Math.random() * 1020 - 30;
      if (kind === 'ember') {
        G.FX.Particles.spawn({
          x, y: cam.y + 560 + Math.random() * 60,
          vx: (Math.random() - 0.5) * 30 + 12, vy: -30 - Math.random() * 70,
          life: 2.2 + Math.random() * 2.4, size: 1 + Math.random() * 1.8, endSize: 0,
          color: Math.random() < 0.5 ? th.accent : th.glow, alpha: 0.55, flicker: 0.6
        });
      } else if (kind === 'bubble') {
        G.FX.Particles.spawn({
          x, y: cam.y + 500 + Math.random() * 120,
          vx: (Math.random() - 0.5) * 14, vy: -18 - Math.random() * 40,
          life: 2.4, size: 1.4 + Math.random() * 2, endSize: 0.4,
          color: th.accent, alpha: 0.4, type: 'ring'
        });
      } else if (kind === 'dust') {
        G.FX.Particles.spawn({
          x, y: cam.y + Math.random() * 540,
          vx: (Math.random() - 0.5) * 10, vy: -4 - Math.random() * 10,
          life: 4 + Math.random() * 3, size: 0.8 + Math.random() * 1.2, endSize: 0,
          color: Math.random() < 0.3 ? th.accent : '#8a7f9a', alpha: 0.35
        });
      } else if (kind === 'ash') {
        G.FX.Particles.spawn({
          x: cam.x + 1020, y: cam.y + Math.random() * 540,
          vx: -60 - Math.random() * 120, vy: 8 + Math.random() * 20,
          life: 2.4 + Math.random() * 2, size: 0.9 + Math.random() * 1.6, endSize: 0,
          color: Math.random() < 0.4 ? th.glow : '#9aa4bb', alpha: 0.4
        });
      }
    }
    respawn() {
      const idx = this.lastShrine;
      const s = this.level.shrines[idx] || this.level.shrines[0];
      if (!s) {
        this.player.respawn(this.level.spawn.x, this.level.spawn.y);
        this.deathHandled = false;
        return;
      }
      const c = this.chamberAt(s.x);
      this.player.respawn(s.x, G.Level.GROUND_Y - 70);
      this.player.bossLock = null;
      this.projectiles.length = 0;
      this.deathHandled = false;
      G.FX.Particles.clear();
      G.FX.FloatText.clear();
      this.enemies = this.enemies.filter(e => !this.chamberAt(e.cx));
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const ch = this.chamberAt(this.enemies[i].cx);
        if (ch === c) this.enemies.splice(i, 1);
      }
      for (const sp of this.level.enemySpawns) {
        const ch = this.chamberAt(sp.x);
        if (ch === c) this.enemies.push(new G.Enemy(sp, this));
      }
      if (this.bossStarted && !this.bossDefeated) {
        this.bossStarted = false;
        this.bossReported = false;
        this.bossTimer = 0;
        this.level.gate.closed = false;
        this.level.gate.anim = 0;
        this.refreshSolids();
        this.player.bossLock = null;
        if (this.level.bossSpawn) {
          this.boss = new G.Boss(this.level.dungeon.boss, this, this.level.bossSpawn.x, this.level.bossSpawn.y);
        }
        G.Audio.playMusic(this.level.dungeon.track);
      }
      if (c && c.boss && !this.bossDefeated) {
        this.level.altar.ready = false;
        this.level.altar.done = false;
      }
      G.FX.Camera.reset(this.player.cx, this.player.cy, this.level.width, this.level.height);
    }

    draw(ctx) {
      const cam = G.FX.Camera;
      const lvl = this.level;
      const th = lvl.dungeon.theme;
      const t = this.time;
      if (G.Gfx) G.Gfx.setMood(th, { bloom: lvl.dark ? 0.7 : 0.52, grain: 1, strength: lvl.dark ? 0.26 : 0.36 });
      G.Backdrop.drawBack(ctx, lvl.dungeon, cam, t);

      ctx.save();
      ctx.translate(-Math.round(cam.x) + cam.ox, -Math.round(cam.y) + cam.oy);

      G.Level.draw(ctx, lvl, cam, t);
      G.Projectiles.draw(this.projectiles, ctx, t);
      for (const e of this.enemies) e.draw(ctx, t);
      if (this.boss) this.boss.draw(ctx, t);
      this.player.draw(ctx, t);
      G.FX.Particles.draw(ctx);
      G.FX.FloatText.draw(ctx);

      if (this.altarPrompt) {
        const a = lvl.altar;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.font = '12px Georgia, serif';
        ctx.fillStyle = 'rgba(6,5,5,0.7)';
        const wdt = ctx.measureText(this.prompt).width + 26;
        ctx.fillRect(a.x - wdt / 2, a.y - 150, wdt, 24);
        ctx.strokeStyle = 'rgba(201,162,39,0.4)';
        ctx.strokeRect(a.x - wdt / 2, a.y - 150, wdt, 24);
        ctx.fillStyle = '#e8dfcd';
        ctx.fillText(this.prompt, a.x, a.y - 134);
        ctx.restore();
      }

      ctx.restore();

      G.Backdrop.drawFront(ctx, lvl.dungeon, cam, t);

      // -------- lighting & atmosphere (screen space) --------
      const p = this.player;
      const px = p.cx - cam.x + cam.ox;
      const py = p.cy - cam.y + cam.oy;

      if (lvl.dark) {
        const r = Math.max(60, p.lightRadius) * (p.dead ? 0.4 : 1);
        const g = ctx.createRadialGradient(px, py, r * 0.35, px, py, r * 2.1);
        g.addColorStop(0, 'rgba(3,2,6,0)');
        g.addColorStop(0.4, 'rgba(3,2,6,0.26)');
        g.addColorStop(0.72, 'rgba(3,2,6,0.66)');
        g.addColorStop(1, 'rgba(3,2,6,0.9)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 960, 540);
        // untaken memories glow through the dark
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const m of lvl.memories) {
          if (m.taken) continue;
          const mx = m.x - cam.x + cam.ox;
          const my = m.y + Math.sin(t * 1.25 + m.phase) * 7 - cam.y + cam.oy;
          if (mx < -80 || mx > 1040) continue;
          const mg = ctx.createRadialGradient(mx, my, 2, mx, my, 66);
          mg.addColorStop(0, U.rgba('#f4ecda', 0.5));
          mg.addColorStop(0.4, U.rgba(th.accent, 0.24));
          mg.addColorStop(1, U.rgba(th.accent, 0));
          ctx.fillStyle = mg;
          ctx.beginPath();
          ctx.arc(mx, my, 66, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(246,240,226,0.8)';
          ctx.beginPath();
          ctx.arc(mx, my, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        if (p.hasLantern) {
          const lg = ctx.createRadialGradient(px, py, 2, px, py, r);
          lg.addColorStop(0, 'rgba(255,214,150,0.10)');
          lg.addColorStop(1, 'rgba(255,190,90,0)');
          ctx.fillStyle = lg;
          ctx.fillRect(px - r, py - r, r * 2, r * 2);
        }
      }

      // heat shimmer / lava glow
      if (lvl.hazard === 'fire') {
        const g = ctx.createLinearGradient(0, 300, 0, 540);
        g.addColorStop(0, 'rgba(255,90,20,0)');
        g.addColorStop(1, 'rgba(255,90,20,0.13)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 300, 960, 240);
      }
      if (lvl.hazard === 'water') {
        const g = ctx.createLinearGradient(0, 0, 0, 540);
        g.addColorStop(0, 'rgba(30,110,140,0.10)');
        g.addColorStop(1, 'rgba(10,50,70,0.20)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 960, 540);
      }

      // submerged tint + breath bar
      if (p.inWater) {
        ctx.fillStyle = 'rgba(40,140,170,0.16)';
        ctx.fillRect(0, 0, 960, 540);
        if (!p.hasBoots && p.breath < 1) {
          const bx = px - 60, by = py - 74;
          ctx.fillStyle = 'rgba(4,10,14,0.6)';
          ctx.fillRect(bx, by, 120, 6);
          ctx.fillStyle = p.breath < 0.35 ? '#ff8a6a' : '#8fe6ff';
          ctx.fillRect(bx, by, 120 * p.breath, 6);
          ctx.strokeStyle = 'rgba(180,230,255,0.4)';
          ctx.lineWidth = 1;
          ctx.strokeRect(bx, by, 120, 6);
        }
      }

      // soft light around the player in normal rooms
      if (!lvl.dark) {
        const g = ctx.createRadialGradient(px, py, 10, px, py, 230);
        g.addColorStop(0, U.rgba(lvl.dungeon.theme.light || '#ffe8b0', p.hasLantern ? 0.09 : 0.06));
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px - 230, py - 230, 460, 460);
      }
    }
  }

  G.World = World;
})(window.G);
