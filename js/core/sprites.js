/* Hand-painted SVG sprite assets, loaded once and drawn at HD.
 * Vector fallbacks stay in the entity code, so a missing asset can never
 * blank the game out.
 */
(function (G) {
  'use strict';

  const BASE = 'assets/sprites/';

  const FILES = [
    'knight-idle', 'knight-run', 'knight-jump', 'knight-fall',
    'knight-attack', 'knight-guard', 'knight-dash', 'knight-hurt',
    'apprentice-idle', 'apprentice-run',
    'wraith', 'hound', 'archer', 'watcher', 'dummy',
    'sovereign', 'bellows', 'choir', 'mourner', 'gale',
    'altar', 'shrine', 'crow', 'lantern', 'tree', 'gate',
    'statue', 'throne', 'well', 'bench', 'banner', 'urn',
    'feather', 'memory', 'rift',
    'architecture-hall', 'architecture-ruins', 'landscape-mountains',
    'arch-gothic', 'rose-window',
    'item-blade', 'item-shield', 'item-mantle', 'item-boots',
    'item-lantern', 'item-vial', 'item-feather'
  ];

  const Sprites = {
    images: Object.create(null),
    loaded: 0,
    total: FILES.length,
    ready: false,
    failed: [],
    BASE,

    load() {
      if (this._promise) return this._promise;
      this._promise = Promise.all(FILES.map((name) => new Promise((resolve) => {
        const img = new Image();
        img.decoding = 'async';
        img.onload = () => {
          this.images[name] = img;
          this.loaded++;
          resolve(true);
        };
        img.onerror = () => {
          this.failed.push(name);
          this.loaded++;
          resolve(false);
        };
        img.src = BASE + name + '.svg';
      }))).then(() => {
        this.ready = true;
        if (this.failed.length) console.warn('[sprites] missing:', this.failed.join(', '));
        return this;
      });
      return this._promise;
    },

    has(name) {
      const img = this.images[name];
      return !!(img && img.complete && img.naturalWidth > 0);
    },

    /** Draw an image by its bottom-centre anchor in logical coordinates. */
    draw(ctx, name, cx, feetY, w, h, opts) {
      const img = this.images[name];
      if (!img || !img.naturalWidth) return false;
      opts = opts || {};
      const alpha = opts.alpha == null ? 1 : opts.alpha;
      if (alpha <= 0) return true;
      ctx.save();
      ctx.globalAlpha *= alpha;
      if (opts.composite) ctx.globalCompositeOperation = opts.composite;
      ctx.translate(cx, feetY);
      if (opts.rotation) ctx.rotate(opts.rotation);
      if (opts.flip) ctx.scale(-1, 1);
      if (opts.scaleX || opts.scaleY) ctx.scale(opts.scaleX || 1, opts.scaleY || 1);
      ctx.drawImage(img, -w / 2, -h, w, h);
      ctx.restore();
      return true;
    },

    /** Draw with art facing right (no mirroring by default). */
    drawRight(ctx, name, cx, feetY, w, h, opts) {
      opts = opts || {};
      opts.flip = false;
      return this.draw(ctx, name, cx, feetY, w, h, opts);
    },

    knightPose(player) {
      const p = player;
      if (p.dead) return 'knight-hurt';
      if (p.dashTimer > 0) return 'knight-dash';
      if (p.guarding) return 'knight-guard';
      if (p.attackTimer > 0) return 'knight-attack';
      if (p.hurtTimer > 0) return 'knight-hurt';
      if (!p.onGround) return p.vy < 0 ? 'knight-jump' : 'knight-fall';
      if (Math.abs(p.vx) > 40) return 'knight-run';
      return p.ngPlus ? 'apprentice-idle' : 'knight-idle';
    },

    knight(ctx, p, opts) {
      opts = opts || {};
      let pose = this.knightPose(p);
      if (p.ngPlus && pose === 'knight-run' && this.has('apprentice-run')) pose = 'apprentice-run';
      if (!this.has(pose)) return false;
      // Art is authored on a 160x160 canvas with the feet at y=148.
      const h = opts.height || 82;
      const w = h;
      const run = p.onGround && Math.abs(p.vx) > 40;
      const bob = run ? Math.abs(Math.sin(p.walkPhase)) * 1.5 : Math.sin(p.animTime * 1.6) * 0.7;
      const lean = Math.max(-0.09, Math.min(0.09, p.vx * 0.0004));
      const flash = p.invuln > 0 && Math.floor(p.invuln * 22) % 2 === 0;
      ctx.save();
      ctx.translate(p.cx, p.y + p.h - 1 + bob);
      ctx.scale(p.facing, 1);
      if (p.dead) {
        ctx.rotate(-Math.PI / 2 * Math.min(1, p.deathTimer * 2.2));
        ctx.translate(0, -6);
      }
      if (p.hurtTimer > 0) ctx.translate((Math.random() - 0.5) * 3, 0);
      ctx.rotate(lean);
      if (flash) ctx.globalAlpha *= 0.6;
      else if (p.invuln > 0) ctx.globalAlpha *= 0.9;
      if (p.hasLantern) {
        const lg = ctx.createRadialGradient(0, -26, 2, 0, -26, 42);
        lg.addColorStop(0, 'rgba(255,206,138,0.20)');
        lg.addColorStop(1, 'rgba(255,190,90,0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(0, -26, 42, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // soft rim light so the knight reads against the darkest rooms
        const rg = ctx.createRadialGradient(0, -30, 2, 0, -30, 44);
        rg.addColorStop(0, 'rgba(214,228,245,0.10)');
        rg.addColorStop(0.6, 'rgba(214,228,245,0.035)');
        rg.addColorStop(1, 'rgba(214,228,245,0)');
        ctx.fillStyle = rg;
        ctx.fillRect(-44, -74, 88, 82);
      }
      ctx.drawImage(this.images[pose], -w / 2, -h + 4, w, h);
      // carried relics shimmer on the belt
      if (opts.charms) {
        const carried = p.items.filter((id) => id !== 'blade' && id !== 'shield');
        carried.forEach((id, i) => {
          const it = G.Items.get(id);
          if (!it) return;
          ctx.fillStyle = it.color;
          ctx.globalAlpha = 0.55 + Math.sin(p.animTime * 1.8 + i) * 0.2;
          ctx.beginPath();
          ctx.arc(-9 + (i % 3) * 5, -22 + Math.floor(i / 3) * 5, 1.35, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      ctx.restore();
      return true;
    },

    bossName(key) {
      return ({ sovereign: 'sovereign', bellows: 'bellows', choir: 'choir', mourner: 'mourner', gale: 'gale' })[key] || null;
    },

    enemyName(type) {
      return ({ wraith: 'wraith', hound: 'hound', archer: 'archer', watcher: 'watcher', dummy: 'dummy' })[type] || null;
    },

    propName(type) {
      return ({
        altar: 'altar', shrine: 'shrine', tree: 'tree', lamp: 'lantern',
        gate: 'gate', statue: 'statue', throne: 'throne', well: 'well',
        bench: 'bench', banner: 'banner', urn: 'urn'
      })[type] || null;
    }
  };

  G.Sprites = Sprites;
})(window.G);
