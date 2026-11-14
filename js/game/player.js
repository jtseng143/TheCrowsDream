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
      this.lightRadius = this.hasLantern ? 320 : 150;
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
      for (const a of this.afterimages) {
        const k = a.life / a.max;
        ctx.save();
        ctx.globalAlpha = k * 0.22;
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = '#9fd8e8';
        ctx.fillRect(a.x, a.y + 6, this.w, this.h - 6);
        ctx.restore();
      }

      const flick = this.invuln > 0 && Math.floor(this.invuln * 22) % 2 === 0;
      ctx.save();
      if (!this.dead) {
        const sy = this.y + this.h;
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.ellipse(this.cx, sy - 1, 14, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.translate(this.cx, this.y + this.h);
      ctx.scale(this.facing, 1);
      if (flick) ctx.globalAlpha = 0.55;
      if (this.dead) {
        ctx.rotate(-Math.PI / 2 * Math.min(1, this.deathTimer * 2.2));
        ctx.translate(0, -6);
      }
      if (this.hurtTimer > 0) ctx.translate((Math.random() - 0.5) * 3, 0);

      const run = this.onGround && Math.abs(this.vx) > 40;
      const swing = run ? Math.sin(this.walkPhase) : Math.sin(time * 1.6) * 0.12;
      const bob = this.onGround ? Math.abs(Math.sin(this.walkPhase)) * 1.6 : 0;
      const crouch = this.landTimer > 0 ? 2 : 0;
      const guard = this.guarding;
      const air = !this.onGround;
      const drag = U.clamp(-this.vx * 0.03, -9, 9);

      // cloak
      const cg = ctx.createLinearGradient(0, -36, 0, 0);
      cg.addColorStop(0, '#3a3742');
      cg.addColorStop(0.6, '#26242c');
      cg.addColorStop(1, '#17161c');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.moveTo(-7, -34 + bob);
      ctx.quadraticCurveTo(-18 - drag * 0.4, -20, -14 - drag, -1);
      ctx.quadraticCurveTo(-4, 2, 4, -1);
      ctx.quadraticCurveTo(9, -18, 7, -34 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b08d3f';
      ctx.beginPath();
      ctx.arc(0, -31 + bob, 2.2, 0, Math.PI * 2);
      ctx.fill();

      // legs
      const l1 = air ? -0.5 : swing * 0.5;
      const l2 = air ? 0.35 : -swing * 0.5;
      for (const pair of [[-4, l1], [4, l2]]) {
        ctx.save();
        ctx.translate(pair[0], -15 + crouch);
        ctx.rotate(pair[1]);
        ctx.fillStyle = '#26242b';
        ctx.fillRect(-3, 0, 6, 12);
        ctx.fillStyle = '#3a2f26';
        ctx.fillRect(-4, 9, 8, 5);
        ctx.restore();
      }

      // scarf
      ctx.fillStyle = '#7d1f21';
      ctx.beginPath();
      ctx.moveTo(-6, -27 + bob);
      ctx.lineTo(7, -26 + bob);
      ctx.lineTo(9 + Math.sin(time * 3) * 1.4, -20 + bob);
      ctx.lineTo(-7, -21 + bob);
      ctx.closePath();
      ctx.fill();

      // torso
      const tg = ctx.createLinearGradient(-8, -32, 9, -16);
      tg.addColorStop(0, '#6a675e');
      tg.addColorStop(0.5, '#4c4a44');
      tg.addColorStop(1, '#2e2d2a');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(-8, -31 + bob);
      ctx.lineTo(8, -31 + bob);
      ctx.lineTo(9, -17 + bob);
      ctx.lineTo(-9, -17 + bob);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,19,18,0.65)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-8.5 + i * 0.4, -28 + i * 4 + bob);
        ctx.lineTo(8.5 - i * 0.4, -28 + i * 4 + bob);
        ctx.stroke();
      }
      ctx.fillStyle = '#8a6b32';
      ctx.fillRect(-9, -19 + bob, 18, 3);
      // rim light
      ctx.strokeStyle = 'rgba(255,226,180,0.22)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(8.4, -30 + bob);
      ctx.lineTo(9.4, -18 + bob);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,226,180,0.18)';
      ctx.beginPath();
      ctx.moveTo(-6, -33 + bob);
      ctx.quadraticCurveTo(-1, -36 + bob, 4, -34 + bob);
      ctx.stroke();
      // carried relics on the back
      const carried = this.items.filter(id => id !== 'blade' && id !== 'shield');
      ctx.save();
      ctx.translate(-9, -30 + bob);
      carried.forEach((id, i) => {
        const it = G.Items.get(id);
        if (!it) return;
        ctx.save();
        ctx.translate(-2 - (i % 2) * 3, i * 5.4);
        ctx.globalAlpha = 0.9;
        it.icon(ctx, 13, time + i);
        ctx.restore();
      });
      ctx.restore();

      // lantern
      if (this.hasLantern) {
        const lx = -10, ly = -20 + bob;
        const lg = ctx.createRadialGradient(lx, ly, 1, lx, ly, 30);
        lg.addColorStop(0, 'rgba(255,214,140,0.34)');
        lg.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f0c46a';
        ctx.fillRect(lx - 2, ly - 2, 4, 6);
        ctx.strokeStyle = 'rgba(60,45,25,0.9)';
        ctx.beginPath();
        ctx.moveTo(lx, ly - 2);
        ctx.lineTo(-6, -27 + bob);
        ctx.stroke();
      }

      // head
      const hx = 1 + (air ? -1 : 0), hy = -36 + bob + (this.attackTimer > 0 ? 1 : 0);
      ctx.fillStyle = '#c8ab8e';
      ctx.beginPath();
      ctx.arc(hx, hy, 5.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cfc6b4';
      ctx.beginPath();
      ctx.moveTo(hx - 4.6, hy + 1);
      ctx.quadraticCurveTo(hx, hy + 9, hx + 4.4, hy + 0.5);
      ctx.quadraticCurveTo(hx + 1, hy + 3.5, hx - 4.6, hy + 1);
      ctx.fill();
      ctx.fillStyle = '#2b2932';
      ctx.beginPath();
      ctx.arc(hx - 1.4, hy - 0.6, 7.2, Math.PI * 0.78, Math.PI * 2.14);
      ctx.quadraticCurveTo(hx + 7, hy + 2.4, hx + 3, hy + 4.2);
      ctx.lineTo(hx + 3.4, hy - 2.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,0.85)';
      ctx.fillRect(hx + 1.6, hy - 1.6, 1.7, 1.4);

      // arm + sword
      const atkP = this.attackTimer > 0 ? 1 - this.attackTimer / this.attackDuration() : -1;
      let swordAng = -0.55 + Math.sin(time * 1.4) * 0.04;
      let handX = 5, handY = -22 + bob;
      if (air) swordAng = -1.2;
      if (guard) swordAng = -1.9;
      if (atkP >= 0) {
        const swingT = U.clamp((atkP - 0.1) / 0.42, 0, 1);
        const e = U.easeOutCubic(swingT);
        const startA = this.attackIndex === 2 ? -2.1 : -1.75;
        const endA = this.attackIndex === 2 ? 0.7 : 0.55;
        swordAng = U.lerp(startA, endA, e);
        handX = 6 + Math.sin(e * Math.PI) * 6;
        handY = -24 + bob + Math.cos(e * Math.PI) * 3;
      }
      ctx.strokeStyle = '#3d3b3a';
      ctx.lineWidth = 4.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(2, -28 + bob);
      ctx.lineTo(handX - 1, handY + 1);
      ctx.stroke();
      ctx.fillStyle = '#c8ab8e';
      ctx.beginPath();
      ctx.arc(handX, handY, 2.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(swordAng);
      const bladeLen = this.hasBlade ? 40 : 28;
      const bg2 = ctx.createLinearGradient(0, -2, bladeLen, 2);
      if (this.hasBlade) {
        bg2.addColorStop(0, '#f2fbff');
        bg2.addColorStop(0.5, '#cfe3ee');
        bg2.addColorStop(1, '#8ea9b8');
      } else {
        bg2.addColorStop(0, '#b9b4a8');
        bg2.addColorStop(1, '#6d685e');
      }
      ctx.fillStyle = bg2;
      ctx.beginPath();
      ctx.moveTo(4, -2.1);
      ctx.lineTo(bladeLen, -1.2);
      ctx.lineTo(bladeLen + 3, 0);
      ctx.lineTo(bladeLen, 1.2);
      ctx.lineTo(4, 1.6);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b08d3f';
      ctx.fillRect(2.4, -3.4, 2.6, 6.8);
      ctx.fillStyle = '#3a2d20';
      ctx.fillRect(-4, -1.6, 6.6, 3.2);
      if (this.hasBlade) {
        ctx.fillStyle = 'rgba(220,245,255,' + (0.4 + Math.sin(time * 3) * 0.15) + ')';
        ctx.beginPath();
        ctx.arc(5, 0, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      if (atkP >= 0.08 && atkP <= 0.82) {
        const t2 = U.clamp((atkP - 0.08) / 0.6, 0, 1);
        const a0 = this.attackIndex === 2 ? -2.3 : -1.8;
        const a1 = U.lerp(a0, this.attackIndex === 2 ? 1.0 : 0.7, U.easeOutCubic(t2));
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5 * (1 - t2 * 0.6);
        ctx.strokeStyle = this.hasBlade ? '#dff4ff' : '#cfc6b4';
        ctx.lineWidth = this.attackIndex === 2 ? 4.2 : 2.6;
        ctx.beginPath();
        ctx.arc(2, -22 + bob, this.reach * 0.82, a0, a1);
        ctx.stroke();
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 10;
        ctx.stroke();
        ctx.restore();
      }

      // shield
      const shieldGuard = guard || this.blockFlash > 0;
      ctx.save();
      ctx.translate(shieldGuard ? 9 : -7, shieldGuard ? -24 + bob : -26 + bob);
      ctx.globalAlpha = this.hasShield ? 1 : 0.45;
      const sg = ctx.createRadialGradient(-2, -3, 1, 0, 0, 11);
      sg.addColorStop(0, shieldGuard ? '#8e8a7c' : '#6a675e');
      sg.addColorStop(1, '#2f2d29');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = this.hasShield ? '#b79a4a' : '#5a5448';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232,223,205,0.35)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(0, 0, 5.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      if (this.blockFlash > 0) {
        ctx.save();
        ctx.globalAlpha = this.blockFlash * 2.4;
        ctx.strokeStyle = '#ffe8b0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(11, -24 + bob, 14, -0.9, 0.9);
        ctx.stroke();
        ctx.restore();
      }

      if (this.burnTime > 0) {
        ctx.globalAlpha = 0.35 + Math.sin(time * 20) * 0.2;
        ctx.fillStyle = '#ff7a2a';
        ctx.beginPath();
        ctx.ellipse(0, -20, 14, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  G.Player = Player;
})(window.G);
