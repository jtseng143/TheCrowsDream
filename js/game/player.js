/* The old knight: physics, combat, and vector art. */
(function (G) {
  'use strict';
  const U = G.U;

  const GRAV = 1750;
  const RUN = 208;
  const ACCEL = 1900;
  const FRICTION = 2300;
  const JUMP_V = 614;
  const DOUBLE_V = 545;
  const MAX_FALL = 940;
  const COYOTE = 0.10;
  const JUMP_BUFFER = 0.12;

  class Player {
    constructor(x, y, items, opts) {
      opts = opts || {};
      this.w = 22;
      this.h = 40;
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.facing = 1;
      this.onGround = false;
      this.wasOnGround = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.jumpsLeft = 1;
      this.items = items ? items.slice() : [];
      this.ngPlus = !!opts.ngPlus;

      this.maxHealth = opts.maxHealth || 100;
      this.health = this.maxHealth;
      this.maxStamina = 100;
      this.stamina = this.maxStamina;
      this.staminaDelay = 0;
      this.heals = 0;

      this.invuln = 0;
      this.hurtTimer = 0;
      this.stunTimer = 0;
      this.guardBreak = 0;
      this.attackTimer = 0;
      this.attackIndex = 0;
      this.comboWindow = 0;
      this.guarding = false;
      this.blockFlash = 0;
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.dashDir = 1;
      this.afterimages = [];
      this.attackSerial = 0;
      this.stepTimer = 0;
      this.animTime = 0;
      this.breath = 1;
      this.inWater = false;
      this.burnTime = 0;
      this.dead = false;
      this.deathTimer = 0;
      this.walkPhase = 0;
      this.safeX = x;
      this.safeY = y;
      this.safeTimer = 0;
      this.leanX = 0;
      this.healTimer = 0;
      this.landTimer = 0;
      this.fallSpeed = 0;
      this.refresh();
    }

    refresh() {
      const has = (id) => this.items.indexOf(id) >= 0;
      this.hasBlade = has('blade');
      this.hasShield = has('shield');
      this.hasBoots = has('boots');
      this.hasMantle = has('mantle');
      this.hasLantern = has('lantern');
      this.hasFeather = has('feather');
      this.hasVial = has('vial');
      this.damageMul = this.hasBlade ? 1 : 0.52;
      this.reach = this.hasBlade ? 44 : 32;
      this.damage = [26, 24, 36].map(d => Math.round(d * this.damageMul));
      this.lightRadius = this.hasLantern ? 340 : 190;
      this.maxJumps = this.hasFeather ? 2 : 1;
      this.maxHeals = this.hasVial ? 3 : 0;
      if (this.heals > this.maxHeals) this.heals = this.maxHeals;
      this.armor = this.hasMantle ? 4 : 0;
    }

    get cx() { return this.x + this.w / 2; }
    get cy() { return this.y + this.h / 2; }

    attackBox() {
      if (this.attackTimer <= 0) return null;
      const dur = this.attackDuration();
      const t = 1 - this.attackTimer / dur;
      if (t < 0.18 || t > 0.66) return null;
      const reach = this.reach;
      const hgt = this.attackIndex === 2 ? 42 : 30;
      return {
        x: this.facing > 0 ? this.x + this.w - 4 : this.x - reach + 4,
        y: this.y + 1 - (this.attackIndex === 2 ? 4 : 0),
        w: reach,
        h: hgt,
        dmg: this.damage[this.attackIndex],
        index: this.attackIndex,
        knock: this.attackIndex === 2 ? 340 : 170
      };
    }

    attackDuration() {
      return this.attackIndex === 2 ? 0.44 : 0.32;
    }
    hurt(amount, fromX, opts) {
      if (this.dead) return;
      opts = opts || {};
      if (this.invuln > 0 && !opts.ignoreIframes) return;
      let dmg = amount;
      if (this.guarding && !opts.unblockable && this.guardBreak <= 0) {
        const cut = this.hasShield ? 0.8 : 0.35;
        dmg *= (1 - cut);
        const cost = amount * (this.hasShield ? 0.9 : 1.5);
        this.stamina -= cost;
        this.blockFlash = 0.24;
        G.Audio.sfx('block', { pitch: this.hasShield ? 1 : 0.7 });
        G.FX.Particles.burst(this.cx + this.facing * 14, this.cy - 2, 8, {
          colors: ['#e8dfcd', '#ffd9a0'], speedMin: 40, speedMax: 160, lifeMin: 0.1, lifeMax: 0.3, sizeMin: 1, sizeMax: 2
        });
        if (this.stamina <= 0) {
          this.stamina = 0;
          this.guardBreak = 0.7;
          this.stunTimer = 0.45;
        }
      }
      dmg = Math.max(1, Math.round(dmg - this.armor * 0.5));
      this.health -= dmg;
      this.hurtTimer = 0.36;
      this.invuln = opts.iframes || 0.85;
      const dir = fromX == null ? -this.facing : (this.cx < fromX ? -1 : 1);
      this.vx = dir * (opts.knock || 210);
      if (!opts.noLift) this.vy = Math.min(this.vy, -170);
      this.guarding = false;
      G.FX.Camera.kick(opts.shake == null ? 8 : opts.shake);
      G.FX.Screen.hit(0.06);
      G.FX.Screen.doFlash('#7d1f21', 0.14);
      G.Audio.sfx('hurt');
      G.FX.FloatText.add(this.cx, this.y - 8, `-${dmg}`, { color: '#ff9b8a', size: 15 });
      G.FX.Particles.burst(this.cx, this.cy, 12, {
        colors: ['#8d1f1f', '#5a1414', '#c96a3f'], speedMin: 50, speedMax: 240,
        grav: 900, lifeMin: 0.2, lifeMax: 0.6, sizeMin: 1.4, sizeMax: 3.2, type: 'square'
      });
      if (this.health <= 0) {
        this.health = 0;
        this.die();
      }
    }

    heal(amount) {
      if (this.health >= this.maxHealth) return false;
      this.health = Math.min(this.maxHealth, this.health + amount);
      this.healTimer = 0.5;
      G.FX.Particles.burst(this.cx, this.cy - 4, 22, {
        colors: ['#ffe8b0', '#ffd9a0', '#fff6df'], speedMin: 20, speedMax: 110,
        lifeMin: 0.3, lifeMax: 1.0, sizeMin: 1, sizeMax: 2.6
      });
      G.Audio.sfx('heal');
      G.FX.FloatText.add(this.cx, this.y - 16, `+${amount}`, { color: '#ffe8b0', size: 15 });
      return true;
    }

    die() {
      if (this.dead) return;
      this.dead = true;
      this.deathTimer = 0;
      G.Audio.sfx('death');
      G.FX.Screen.doFlash('#000000', 0.3);
    }

    respawn(x, y) {
      this.x = x; this.y = y;
      this.vx = 0; this.vy = 0;
      this.health = this.maxHealth;
      this.stamina = this.maxStamina;
      this.dead = false;
      this.deathTimer = 0;
      this.invuln = 1.2;
      this.breath = 1;
      this.heals = this.maxHeals;
      this.safeX = x; this.safeY = y;
      G.FX.Screen.setFade(1);
      G.FX.Screen.to(0, 1.6);
    }
    update(dt, world) {
      this.animTime += dt;
      this.invuln = Math.max(0, this.invuln - dt);
      this.hurtTimer = Math.max(0, this.hurtTimer - dt);
      this.blockFlash = Math.max(0, this.blockFlash - dt);
      this.guardBreak = Math.max(0, this.guardBreak - dt);
      this.dashCooldown = Math.max(0, this.dashCooldown - dt);
      this.comboWindow = Math.max(0, this.comboWindow - dt);
      this.landTimer = Math.max(0, this.landTimer - dt);
      this.healTimer = Math.max(0, this.healTimer - dt);
      this.stunTimer = Math.max(0, this.stunTimer - dt);
      this.burnTime = Math.max(0, this.burnTime - dt);

      if (this.dead) {
        this.deathTimer += dt;
        this.vy += GRAV * dt * 0.6;
        this.y += this.vy * dt;
        this.vx *= Math.pow(0.02, dt);
        this.x += this.vx * dt;
        return;
      }

      const canActInput = world.inputEnabled && !world.frozen;
      const frozen = world.frozen;

      const wasAttacking = this.attackTimer > 0;
      this.attackTimer = Math.max(0, this.attackTimer - dt);
      if (wasAttacking && this.attackTimer === 0) {
        if (this.attackIndex < 2) {
          this.comboWindow = 0.32;
        } else {
          this.attackIndex = 0;
          this.comboWindow = 0;
        }
      }
      if (this.attackTimer === 0 && this.comboWindow <= 0) this.attackIndex = 0;

      if (this.staminaDelay > 0) this.staminaDelay -= dt;
      if (this.staminaDelay <= 0 && !this.guarding) {
        this.stamina = Math.min(this.maxStamina, this.stamina + dt * 30);
      }

      let move = 0;
      const canAct = canActInput && this.stunTimer <= 0 && this.guardBreak <= 0;

      if (this.dashTimer > 0) {
        this.dashTimer -= dt;
        this.vx = this.dashDir * 470;
        this.vy = Math.min(this.vy, 40);
        this.afterimages.push({ x: this.x, y: this.y, facing: this.facing, life: 0.22, max: 0.22 });
        if (Math.random() < 0.5) {
          G.FX.Particles.spawn({
            x: this.cx - this.dashDir * 8, y: this.cy + (Math.random() - 0.5) * 26,
            vx: -this.dashDir * 40, vy: -10, life: 0.3, size: 2, endSize: 0,
            color: '#cfe3ee', alpha: 0.5
          });
        }
      } else if (canAct) {
        if (this.attackTimer <= 0) {
          if (G.Input.down('left')) move -= 1;
          if (G.Input.down('right')) move += 1;
        }
        this.guarding = G.Input.down('guard') && this.onGround && this.attackTimer <= 0 && this.stamina > 4;
        if (this.guarding) {
          this.stamina -= dt * 10;
          this.staminaDelay = 1.4;
          if (this.stamina <= 0) {
            this.stamina = 0;
            this.guarding = false;
            this.guardBreak = 0.7;
          }
          if (move !== 0) this.facing = move > 0 ? 1 : -1;
        }
        if (G.Input.justPressed('attack') && this.attackTimer <= 0 && this.stamina >= 8) {
          this.attackIndex = (this.comboWindow > 0) ? Math.min(this.attackIndex + 1, 2) : 0;
          this.comboWindow = 0;
          this.attackTimer = this.attackDuration();
          this.attackSerial++;
          this.stamina -= 12;
          this.staminaDelay = 0.6;
          this.vx += this.facing * 40;
          if (move !== 0) this.facing = move > 0 ? 1 : -1;
          G.Audio.sfx(this.attackIndex === 2 ? 'swingHeavy' : 'swing', { pitch: 1 + this.attackIndex * 0.06 });
          const bx = this.cx + this.facing * (this.reach * 0.55);
          G.FX.Particles.burst(bx, this.cy - 2, this.attackIndex === 2 ? 10 : 5, {
            angle: this.facing > 0 ? -0.5 : Math.PI + 0.5, spread: 1.1,
            colors: ['#e8dfcd', '#cfe3ee'], speedMin: 120, speedMax: 300,
            lifeMin: 0.08, lifeMax: 0.24, sizeMin: 1, sizeMax: 2.2, type: 'line'
          });
        }
        if (G.Input.justPressed('dash') && this.dashCooldown <= 0 && this.stamina >= 20) {
          this.dashTimer = 0.16;
          this.dashCooldown = 0.62;
          this.dashDir = move !== 0 ? move : this.facing;
          this.facing = this.dashDir;
          this.stamina -= 20;
          this.staminaDelay = 0.5;
          this.invuln = Math.max(this.invuln, 0.24);
          G.Audio.sfx('dash');
          G.FX.Camera.kick(2.5);
        }
        if (G.Input.justPressed('jump')) this.jumpBuffer = JUMP_BUFFER;
      }

      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
      this.coyote = this.onGround ? COYOTE : Math.max(0, this.coyote - dt);

      if (this.dashTimer <= 0) {
        let target = move * (this.guarding ? RUN * 0.4 : RUN);
        if (this.inWater) target *= this.hasBoots ? 0.78 : 0.58;
        if (this.attackTimer > 0) target *= 0.35;
        if (frozen) target = 0;
        if (move !== 0 && !frozen) {
          this.vx = U.approach(this.vx, target, ACCEL * dt * (this.onGround ? 1 : 0.75));
          if (this.attackTimer <= 0 && !this.guarding) this.facing = move > 0 ? 1 : -1;
        } else {
          this.vx = U.approach(this.vx, 0, FRICTION * dt * (this.onGround ? 1 : 0.35));
        }
      }
      if (this.jumpBuffer > 0 && canAct) {
        if (this.coyote > 0 || this.inWater) {
          this.vy = -(this.inWater ? (this.hasBoots ? 340 : 280) : JUMP_V);
          this.jumpBuffer = 0;
          this.coyote = 0;
          this.jumpsLeft = this.maxJumps - 1;
          this.onGround = false;
          G.Audio.sfx('jump', { pitch: this.inWater ? 0.7 : 1 });
          if (this.inWater) {
            G.FX.Particles.burst(this.cx, this.y + this.h, 8, {
              colors: ['#9fe6ff'], speedMin: 30, speedMax: 120, lifeMin: 0.2, lifeMax: 0.5
            });
          }
        } else if (this.jumpsLeft > 0) {
          this.vy = -DOUBLE_V;
          this.jumpsLeft--;
          this.jumpBuffer = 0;
          G.Audio.sfx('doubleJump');
          G.FX.Particles.burst(this.cx, this.y + this.h - 4, 14, {
            colors: ['#dcd6f0', '#b8b1d8', '#ffffff'], speedMin: 20, speedMax: 130,
            angle: Math.PI / 2, spread: 2.4, lifeMin: 0.2, lifeMax: 0.5, sizeMin: 1, sizeMax: 2.4
          });
        }
      }
      if (G.Input.justReleased('jump') && this.vy < -220) this.vy *= 0.55;

      // Water buoyancy
      this.inWater = false;
      for (const hz of world.level.hazards) {
        if (hz.kind !== 'water') continue;
        if (this.cx > hz.x && this.cx < hz.x + hz.w && this.y + this.h > hz.y + 8) {
          this.inWater = true;
          break;
        }
      }
      if (this.inWater) {
        this.vy += GRAV * (this.hasBoots ? 0.22 : 0.16) * dt;
        this.vy = Math.min(this.vy, 130);
      } else {
        this.vy += GRAV * dt;
      }
      this.vy = Math.min(this.vy, MAX_FALL);

      // Updrafts in the windward cliffs
      for (const up of world.level.updrafts) {
        if (this.cx > up.x && this.cx < up.x + up.w && this.y + this.h > up.y && this.y < up.y + up.h) {
          this.vy -= 2100 * dt;
          this.vy = Math.max(this.vy, -520);
          this.jumpsLeft = Math.max(this.jumpsLeft, this.maxJumps - 1);
        }
      }

      this.fallSpeed = this.vy;
      this.moveAndCollide(dt, world);

      if (this.onGround) {
        this.jumpsLeft = this.maxJumps - 1;
        this.breath = 1;
      }
      this.updateEnvironment(dt, world);

      if (this.onGround && Math.abs(this.vx) > 40 && !this.inWater) {
        this.stepTimer -= dt;
        if (this.stepTimer <= 0) {
          this.stepTimer = 0.3;
          G.Audio.sfx('step');
          G.FX.Particles.spawn({
            x: this.cx - this.facing * 6, y: this.y + this.h - 1,
            vx: -this.facing * 18, vy: -16, life: 0.5, size: 2.2, endSize: 0,
            color: world.level.dungeon.theme.edge, alpha: 0.35, additive: false
          });
        }
      }

      if (this.onGround && !this.wasOnGround) {
        if (this.fallSpeed > 300) {
          G.Audio.sfx('land', { volume: U.clamp(this.fallSpeed / 700, 0.3, 1) });
          G.FX.Particles.burst(this.cx, this.y + this.h, 8, {
            colors: [world.level.dungeon.theme.edge, '#cfc6b4'], speedMin: 30, speedMax: 120,
            angle: -Math.PI / 2, spread: 2.2, grav: 600, lifeMin: 0.15, lifeMax: 0.4,
            sizeMin: 1, sizeMax: 2.4, additive: false
          });
          if (this.fallSpeed > 620) G.FX.Camera.kick(3);
        }
        this.landTimer = 0.12;
      }
      this.wasOnGround = this.onGround;

      if (this.onGround && Math.abs(this.vx) > 20) this.walkPhase += Math.abs(this.vx) * dt * 0.055;
      else this.walkPhase += dt * 1.4;
      this.leanX = U.damp(this.leanX, this.onGround ? this.facing * 2 : this.facing * 1, 8, dt);

      for (let i = this.afterimages.length - 1; i >= 0; i--) {
        this.afterimages[i].life -= dt;
        if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
      }

      if (canAct && this.heals > 0 && this.health < this.maxHealth && G.Input.justPressed('heal')) {
        this.heals--;
        this.heal(45);
        G.FX.Screen.doFlash('#ffe8b0', 0.1);
      }

      this.safeTimer -= dt;
      if (this.onGround && this.safeTimer <= 0 && !this.inWater) {
        this.safeX = this.x;
        this.safeY = this.y - 4;
        this.safeTimer = 0.5;
      }

      if (this.y > world.level.deathY) {
        this.hurt(26, null, { ignoreIframes: true, noLift: true, unblockable: true });
        this.x = U.clamp(this.safeX, 20, world.level.width - 40);
        this.y = this.safeY - 20;
        this.vx = 0;
        this.vy = 0;
        G.FX.Screen.doFlash('#000000', 0.5);
        G.FX.Camera.kick(6);
      }
      this.x = U.clamp(this.x, 0, world.level.width - this.w);
    }

    moveAndCollide(dt, world) {
      const solids = world.solids;
      const prevX = this.x;
      this.x += this.vx * dt;
      for (const p of solids) {
        if (!U.aabb(this, p)) continue;
        if (prevX + this.w <= p.x + 0.6) {
          this.x = p.x - this.w;
          if (this.vx > 0) this.vx = 0;
        } else if (prevX >= p.x + p.w - 0.6) {
          this.x = p.x + p.w;
          if (this.vx < 0) this.vx = 0;
        } else {
          // embedded in geometry: push out the nearer side
          if (this.x + this.w / 2 < p.x + p.w / 2) this.x = p.x - this.w;
          else this.x = p.x + p.w;
          this.vx = 0;
        }
      }
      this.y += this.vy * dt;
      this.onGround = false;
      for (const p of solids) {
        if (!U.aabb(this, p)) continue;
        if (this.vy >= 0 && this.y + this.h - this.vy * dt <= p.y + 10) {
          this.y = p.y - this.h;
          this.onGround = true;
          this.vy = 0;
        } else if (this.vy < 0) {
          this.y = p.y + p.h;
          this.vy = 20;
        } else {
          const o = U.overlap(this, p);
          if (o.ox < o.oy) {
            this.x += (this.x + this.w / 2 < p.x + p.w / 2) ? -o.ox : o.ox;
          } else {
            this.y = p.y - this.h;
            this.onGround = true;
            this.vy = 0;
          }
        }
      }
      if (this.bossLock) {
        if (this.x > this.bossLock.maxX) this.x = this.bossLock.maxX;
        if (this.x < this.bossLock.minX) this.x = this.bossLock.minX;
      }
    }

    updateEnvironment(dt, world) {
      const lvl = world.level;
      let inLava = false;
      for (const hz of lvl.hazards) {
        if (hz.kind !== 'lava' && hz.kind !== 'fire') continue;
        if (this.cx > hz.x && this.cx < hz.x + hz.w && this.y + this.h > hz.y + 8) inLava = true;
      }
      if (inLava) {
        if (this.hasMantle) {
          if (Math.random() < 0.4) {
            G.FX.Particles.spawn({
              x: this.cx + (Math.random() - 0.5) * 16, y: this.y + this.h - 4,
              vx: (Math.random() - 0.5) * 30, vy: -60, life: 0.5, size: 1.6, endSize: 0,
              color: '#ffb15c', alpha: 0.7
            });
          }
        } else {
          this.burnTime = 0.5;
          this.hurt(13 * dt, null, { ignoreIframes: true, noLift: true, unblockable: true, iframes: 0 });
          if (Math.random() < 0.5) {
            G.FX.Particles.spawn({
              x: this.cx, y: this.y + this.h / 2, vx: 0, vy: -80, life: 0.4,
              size: 2.4, endSize: 0, color: '#ff7a2a'
            });
          }
        }
      }
      if (this.inWater && !this.hasBoots) {
        this.breath -= dt * 0.19;
        if (this.breath <= 0) {
          this.breath = 0;
          this.hurt(11 * dt, null, { ignoreIframes: true, noLift: true, unblockable: true, iframes: 0 });
          if (Math.random() < 0.3) {
            G.FX.Particles.spawn({
              x: this.cx, y: this.y + 8, vx: 0, vy: -50, life: 0.5, size: 2, endSize: 0, color: '#bfe9ff'
            });
          }
        }
        if (Math.random() < 0.3) {
          G.FX.Particles.spawn({
            x: this.cx + 8, y: this.y + 10, vx: 6, vy: -40, life: 0.6, size: 1.8, endSize: 2.6,
            color: '#cdefff', alpha: 0.4
          });
        }
      } else if (this.breath < 1) {
        this.breath = Math.min(1, this.breath + dt * 0.5);
      }
    }
    draw(ctx, time) {
      // trailing echoes while dashing
      for (const a of this.afterimages) {
        const k = a.life / a.max;
        ctx.save();
        ctx.globalAlpha = k * 0.16;
        ctx.fillStyle = '#cfe3ee';
        ctx.translate(a.x + this.w / 2, a.y + this.h);
        ctx.scale(a.facing, 1);
        ctx.beginPath();
        ctx.moveTo(-6, -33);
        ctx.quadraticCurveTo(-16, -18, -11, -1);
        ctx.lineTo(4, -1);
        ctx.quadraticCurveTo(8, -18, 6, -33);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const flick = this.invuln > 0 && Math.floor(this.invuln * 22) % 2 === 0;
      const dead = this.dead;
      ctx.save();
      // soft shadow
      if (!dead) {
        const sy = this.y + this.h;
        const sh = ctx.createRadialGradient(this.cx, sy - 1, 1, this.cx, sy - 1, 17);
        sh.addColorStop(0, 'rgba(0,0,0,0.4)');
        sh.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sh;
        ctx.beginPath();
        ctx.ellipse(this.cx, sy - 1, 17, 4.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // ---- hand-painted SVG knight (falls back to the vector art below) ----
      if (!dead && G.Sprites && G.Sprites.knight(ctx, this, { charms: true })) {
        const feet = this.y + this.h;
        const atkP = this.attackTimer > 0 ? 1 - this.attackTimer / this.attackDuration() : -1;
        if (atkP >= 0.04 && atkP <= 0.84) {
          const t2 = U.clamp((atkP - 0.04) / 0.66, 0, 1);
          const a0 = this.attackIndex === 2 ? -2.2 : -1.75;
          const a1 = U.lerp(a0, this.attackIndex === 2 ? 1.05 : 0.72, U.easeOutCubic(t2));
          ctx.save();
          ctx.translate(this.cx, feet - 22);
          ctx.scale(this.facing, 1);
          ctx.globalCompositeOperation = 'lighter';
          ctx.strokeStyle = '#f4e7c6';
          ctx.globalAlpha = 0.62 * (1 - t2 * 0.5);
          ctx.lineWidth = this.attackIndex === 2 ? 3.6 : 2.4;
          ctx.beginPath();
          ctx.arc(2, 0, this.reach * 0.9, a0, a1);
          ctx.stroke();
          ctx.globalAlpha = 0.10;
          ctx.lineWidth = this.attackIndex === 2 ? 12 : 8;
          ctx.stroke();
          ctx.restore();
        }
        if (this.blockFlash > 0) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, this.blockFlash * 2.2);
          ctx.strokeStyle = '#ffe8b0';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(this.cx + this.facing * 10, feet - 24, 15, -0.9, 0.9);
          ctx.stroke();
          ctx.restore();
        }
        if (this.burnTime > 0) {
          ctx.save();
          ctx.globalAlpha = 0.24 + Math.sin(time * 20) * 0.14;
          ctx.fillStyle = '#ff8a4a';
          ctx.beginPath();
          ctx.ellipse(this.cx, feet - 28, 14, 25, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
        return;
      }
      ctx.translate(this.cx, this.y + this.h);
      ctx.scale(this.facing, 1);
      if (flick) ctx.globalAlpha = 0.55;
      if (dead) {
        ctx.rotate(-Math.PI / 2 * Math.min(1, this.deathTimer * 2.2));
        ctx.translate(0, -6);
      }
      if (this.hurtTimer > 0) ctx.translate((Math.random() - 0.5) * 3, 0);

      const run = this.onGround && Math.abs(this.vx) > 40;
      const swing = run ? Math.sin(this.walkPhase) : Math.sin(time * 1.5) * 0.1;
      const bob = this.onGround ? Math.abs(Math.sin(this.walkPhase)) * 1.4 : 0;
      const crouch = this.landTimer > 0 ? 2 : 0;
      const guard = this.guarding;
      const air = !this.onGround;
      const lean = U.clamp(this.vx * 0.02, -2.6, 2.6);
      const trail = U.clamp(-this.vx * 0.045, -11, 7);
      const t = time;
      const glowCol = '#f4e7c6';

      // ---- back cloak ----
      const cg = ctx.createLinearGradient(0, -34, 0, 2);
      cg.addColorStop(0, '#2c2838');
      cg.addColorStop(0.55, '#1d1a26');
      cg.addColorStop(1, 'rgba(10,9,13,0.0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-6, -33 + bob);
      ctx.quadraticCurveTo(-17 - trail * 0.5, -22, -13 - trail, -2);
      ctx.quadraticCurveTo(-8, 1, -5 - trail * 0.3, -7);
      ctx.quadraticCurveTo(-1, -2, 3, -1);
      ctx.quadraticCurveTo(9, -18, 7, -33 + bob);
      ctx.closePath();
      ctx.fill();
      // cloak rim light
      ctx.strokeStyle = 'rgba(244,231,198,0.16)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(7, -32 + bob);
      ctx.quadraticCurveTo(9, -18, 3, -2);
      ctx.stroke();

      // ---- scarf ----
      ctx.strokeStyle = '#8e4a52';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(1, -29 + bob);
      ctx.quadraticCurveTo(-9 - trail * 0.6, -26 + bob + Math.sin(t * 2.4) * 2, -16 - trail, -21 + bob + Math.sin(t * 2.4 + 1) * 3);
      ctx.stroke();
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(0, -27 + bob);
      ctx.quadraticCurveTo(-8 - trail * 0.5, -22 + bob - Math.sin(t * 2.1) * 2, -13 - trail, -15 + bob);
      ctx.stroke();

      // ---- legs ----
      const l1 = air ? -0.45 : swing * 0.5;
      const l2 = air ? 0.3 : -swing * 0.5;
      for (const pair of [[-3.4, l1], [3.4, l2]]) {
        ctx.save();
        ctx.translate(pair[0], -14 + crouch);
        ctx.rotate(pair[1]);
        ctx.strokeStyle = '#232030';
        ctx.lineWidth = 4.6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0.6, 10);
        ctx.stroke();
        ctx.fillStyle = '#15131c';
        ctx.beginPath();
        ctx.ellipse(1.4, 12, 4.6, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // ---- torso ----
      ctx.save();
      ctx.translate(0, bob + crouch * 0.4);
      const tg = ctx.createLinearGradient(-6, -32, 7, -15);
      tg.addColorStop(0, '#3a3548');
      tg.addColorStop(0.5, '#26222f');
      tg.addColorStop(1, '#16141c');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(-6.5, -32);
      ctx.quadraticCurveTo(0, -34, 6.5, -32);
      ctx.lineTo(5.5, -17);
      ctx.quadraticCurveTo(0, -14, -5.5, -17);
      ctx.closePath();
      ctx.fill();
      // chest rim
      ctx.strokeStyle = 'rgba(244,231,198,0.22)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(6.2, -31);
      ctx.lineTo(5.3, -18);
      ctx.stroke();
      // belt
      ctx.fillStyle = '#6a5233';
      ctx.fillRect(-6, -18.5, 11.5, 2.2);

      // charms of what is still carried
      const carried = this.items.filter(id => id !== 'blade' && id !== 'shield');
      carried.forEach((id, i) => {
        const it = G.Items.get(id);
        if (!it) return;
        const cx2 = -7 - (i % 2) * 2.4;
        const cy2 = -16 + i * 4.6 + Math.sin(t * 1.6 + i) * 1.2;
        ctx.strokeStyle = 'rgba(200,186,160,0.35)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-4, -17);
        ctx.quadraticCurveTo(cx2 + 4, cy2 - 2, cx2 + 4, cy2);
        ctx.stroke();
        ctx.fillStyle = it.color;
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(cx2 + 4, cy2, 1.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // lantern at the hip
      if (this.hasLantern) {
        const lx = -8, ly = -14;
        const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 36);
        lg.addColorStop(0, 'rgba(255,214,150,0.34)');
        lg.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f0c46a';
        ctx.fillRect(lx - 1.6, ly - 1.5, 3.2, 4.6);
      }
      ctx.restore();

      // ---- head / mask ----
      const hx = 1 + (air ? -0.6 : 0);
      const hy = -34 + bob + (this.attackTimer > 0 ? 0.8 : 0);
      // cowl
      ctx.fillStyle = '#1d1a26';
      ctx.beginPath();
      ctx.arc(hx - 1, hy - 0.6, 7.6, Math.PI * 0.7, Math.PI * 2.2);
      ctx.lineTo(hx + 4.4, hy + 6);
      ctx.quadraticCurveTo(hx - 4, hy + 7, hx - 6.4, hy + 1);
      ctx.closePath();
      ctx.fill();
      // pale mask
      const mg = ctx.createLinearGradient(hx - 4, hy - 6, hx + 4, hy + 5);
      mg.addColorStop(0, '#f4ecda');
      mg.addColorStop(1, '#cdc1aa');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.ellipse(hx + 0.6, hy, 5.4, 6.4, -0.06, 0, Math.PI * 2);
      ctx.fill();
      // eye slits
      ctx.fillStyle = '#141119';
      ctx.beginPath();
      ctx.ellipse(hx - 0.6, hy - 0.4, 1.15, 2.5, -0.14, 0, Math.PI * 2);
      ctx.ellipse(hx + 3.6, hy - 0.4, 1.15, 2.5, -0.14, 0, Math.PI * 2);
      ctx.fill();
      // mask rim
      ctx.strokeStyle = 'rgba(255,248,232,0.55)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.ellipse(hx + 0.6, hy, 5.4, 6.4, -0.06, Math.PI * 1.05, Math.PI * 1.85);
      ctx.stroke();
      // crow on the shoulder
      ctx.save();
      ctx.translate(-4.6, hy + 0.4);
      const cb = Math.sin(t * 1.7) * 0.5;
      ctx.fillStyle = '#0e0d12';
      ctx.beginPath();
      ctx.ellipse(0, 0, 4.4, 2.6, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-3.6, -1.8 + cb, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5.2, -2 + cb);
      ctx.lineTo(-8, -1.1 + cb);
      ctx.lineTo(-5.2, -0.1 + cb);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(240,220,170,0.8)';
      ctx.fillRect(-4.1, -2.2 + cb, 1, 1);
      ctx.restore();

      // ---- arm + sword ----
      const atkP = this.attackTimer > 0 ? 1 - this.attackTimer / this.attackDuration() : -1;
      let swordAng = -0.72 + Math.sin(t * 1.3) * 0.03;
      let handX = 5.2, handY = -21 + bob;
      if (air) swordAng = -1.05;
      if (guard) swordAng = -1.75;
      if (atkP >= 0) {
        const swingT = U.clamp((atkP - 0.08) / 0.44, 0, 1);
        const e = U.easeOutCubic(swingT);
        const startA = this.attackIndex === 2 ? -2.0 : -1.7;
        const endA = this.attackIndex === 2 ? 0.75 : 0.6;
        swordAng = U.lerp(startA, endA, e);
        handX = 6 + Math.sin(e * Math.PI) * 5.5;
        handY = -23 + bob + Math.cos(e * Math.PI) * 2.6;
      }
      ctx.strokeStyle = '#2a2634';
      ctx.lineWidth = 3.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, -27 + bob);
      ctx.quadraticCurveTo(5, -24 + bob, handX - 0.5, handY + 0.5);
      ctx.stroke();
      ctx.fillStyle = '#d9cdb8';
      ctx.beginPath();
      ctx.arc(handX, handY, 1.9, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(swordAng);
      const bladeLen = this.hasBlade ? 42 : 30;
      // glowing blade
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const bg2 = ctx.createLinearGradient(2, 0, bladeLen, 0);
      bg2.addColorStop(0, 'rgba(255,248,225,0.85)');
      bg2.addColorStop(1, this.hasBlade ? 'rgba(214,236,255,0.15)' : 'rgba(200,190,170,0.1)');
      ctx.strokeStyle = bg2;
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(2.5, 0);
      ctx.lineTo(bladeLen, 0);
      ctx.stroke();
      ctx.restore();
      // core of the blade
      ctx.strokeStyle = this.hasBlade ? '#f8fcff' : '#cfc6b4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(2.5, 0);
      ctx.lineTo(bladeLen - 1, 0);
      ctx.stroke();
      // guard + grip
      ctx.fillStyle = '#c9a96a';
      ctx.fillRect(0.5, -2.6, 2, 5.2);
      ctx.fillStyle = '#33291f';
      ctx.fillRect(-4, -1.5, 5, 3);
      ctx.restore();

      // ---- slash arc ----
      if (atkP >= 0.06 && atkP <= 0.84) {
        const t2 = U.clamp((atkP - 0.06) / 0.62, 0, 1);
        const a0 = this.attackIndex === 2 ? -2.2 : -1.75;
        const a1 = U.lerp(a0, this.attackIndex === 2 ? 1.05 : 0.72, U.easeOutCubic(t2));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = glowCol;
        ctx.globalAlpha = 0.6 * (1 - t2 * 0.55);
        ctx.lineWidth = this.attackIndex === 2 ? 3.4 : 2.2;
        ctx.beginPath();
        ctx.arc(1.5, -21 + bob, this.reach * 0.86, a0, a1);
        ctx.stroke();
        ctx.globalAlpha = 0.12;
        ctx.lineWidth = this.attackIndex === 2 ? 11 : 7;
        ctx.stroke();
        ctx.restore();
      }

      // ---- shield ----
      const shieldGuard = guard || this.blockFlash > 0;
      ctx.save();
      ctx.translate(shieldGuard ? 7.5 : -6, shieldGuard ? -21 + bob : -23 + bob);
      ctx.globalAlpha = this.hasShield ? 0.95 : 0.4;
      const sg = ctx.createRadialGradient(-1, -2, 1, 0, 0, 9);
      sg.addColorStop(0, '#3d3846');
      sg.addColorStop(1, '#1b1822');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 8.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.hasShield ? 'rgba(214,190,130,0.8)' : 'rgba(120,112,96,0.5)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(244,231,198,0.25)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (this.blockFlash > 0) {
        ctx.save();
        ctx.globalAlpha = this.blockFlash * 2.2;
        ctx.strokeStyle = '#ffe8b0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(9, -21 + bob, 13, -0.9, 0.9);
        ctx.stroke();
        ctx.restore();
      }

      // burning
      if (this.burnTime > 0) {
        ctx.globalAlpha = 0.28 + Math.sin(t * 20) * 0.16;
        ctx.fillStyle = '#ff8a4a';
        ctx.beginPath();
        ctx.ellipse(0, -20, 13, 21, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  G.Player = Player;
})(window.G);
