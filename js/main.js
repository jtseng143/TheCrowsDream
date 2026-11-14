/* Game flow: title, dungeons, the farewell, the village, New Game +. */
(function (G) {
  'use strict';
  const U = G.U, UI = G.UI, W = 960, H = 540;
  const SAVE_KEY = 'crowsdream.save.v2';

  const Game = {
    state: 'title',
    world: null,
    run: null,
    meta: { left: {}, kept: [], firstCompleted: false },
    hasSave: false,
    saveInfo: '',
    ngPlusUnlocked: false,
    cutscene: null,
    cutsceneAfter: null,
    farewell: null,
    pause: null,
    ending: null,
    tutorial: null,
    showControls: 0,
    deathTimer: 0,
    canvas: null,
    ctx: null,

    init(canvas, ctx) {
      this.canvas = canvas;
      this.ctx = ctx;
      G.Input.init(canvas);
      this.loadMeta();
      this.checkSave();
      G.Audio.playMusic('title');
      UI.hud.init();
    },

    loadMeta() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (data.meta) {
          this.meta.left = data.meta.left || {};
          this.meta.kept = data.meta.kept || [];
          this.meta.firstCompleted = !!data.meta.firstCompleted;
        }
        this.ngPlusUnlocked = !!data.ngPlusUnlocked;
        this.savedRun = data.run || null;
      } catch (e) { /* corrupted save: ignore */ }
    },

    checkSave() {
      this.hasSave = !!(this.savedRun && this.savedRun.dungeon);
      if (this.hasSave) {
        const d = G.Dungeons.get(this.savedRun.dungeon) || G.Dungeons.village;
        this.saveInfo = `${d.name} · ${this.savedRun.items ? this.savedRun.items.length : 0} burdens`;
      } else {
        this.saveInfo = '';
      }
    },

    saveGame() {
      if (!this.run) return;
      const payload = {
        v: 2,
        run: {
          mode: this.run.mode,
          dungeon: this.run.dungeon,
          items: this.run.items,
          maxHealth: this.run.maxHealth,
          deaths: this.run.deaths,
          time: Math.round(this.run.time || 0),
          legacyIndex: this.run.legacyIndex || 0,
          memories: this.run.memories || []
        },
        meta: this.meta,
        ngPlusUnlocked: this.ngPlusUnlocked
      };
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      } catch (e) { /* storage may be unavailable */ }
      this.savedRun = payload.run;
      this.hasSave = true;
      const d = G.Dungeons.get(this.run.dungeon) || G.Dungeons.village;
      this.saveInfo = `${d.name} · ${this.run.items.length} burdens`;
    },

    clearSave() {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
      this.hasSave = false;
      this.savedRun = null;
      this.saveInfo = '';
    },

    order() {
      return this.run && this.run.mode === 'legacy' ? G.Dungeons.reverse : G.Dungeons.order;
    },

    startFirstRun() {
      this.meta.left = {};
      this.meta.kept = [];
      this.run = {
        mode: 'first',
        dungeon: 'throne',
        items: G.Items.allIds(),
        maxHealth: 100,
        deaths: 0,
        time: 0,
        legacyIndex: 0,
        memories: []
      };
      this.showControls = 1;
      this.world = null;
      G.Audio.playMusic('throne');
      this.playCutscene(G.Dungeons.prologue, () => this.loadDungeon('throne'));
    },

    continueRun() {
      if (!this.savedRun) return;
      this.run = {
        mode: this.savedRun.mode || 'first',
        dungeon: this.savedRun.dungeon,
        items: this.savedRun.items || G.Items.allIds(),
        maxHealth: this.savedRun.maxHealth || 100,
        deaths: this.savedRun.deaths || 0,
        time: this.savedRun.time || 0,
        legacyIndex: this.savedRun.legacyIndex || 0,
        memories: this.savedRun.memories || []
      };
      this.showControls = 1;
      UI.toast('THE ROAD CONTINUES', { color: '#c9a227' });
      this.loadDungeon(this.run.dungeon);
    },

    startNgPlus() {
      const left = this.meta.left || {};
      const ids = G.Items.allIds();
      const defaults = { throne: 'shield', foundry: 'mantle', cistern: 'boots', catacombs: 'lantern', cliffs: 'vial' };
      for (const id of G.Dungeons.order) {
        if (!left[id] || ids.indexOf(left[id]) < 0) left[id] = defaults[id];
      }
      this.meta.left = left;
      const kept = this.meta.kept && this.meta.kept.length
        ? this.meta.kept.filter(x => ids.indexOf(x) >= 0)
        : ids.filter(x => Object.keys(left).every(k => left[k] !== x));
      this.meta.kept = kept.slice(0, 2);
      this.run = {
        mode: 'legacy',
        dungeon: 'cliffs',
        items: this.meta.kept.slice(),
        maxHealth: 100,
        deaths: 0,
        time: 0,
        legacyIndex: 0,
        memories: []
      };
      this.showControls = 1;
      this.world = null;
      const intro = G.Dungeons.prologueNG.slice();
      intro.push({
        text: this.meta.kept.length
          ? 'At the shrine you take down the two relics he would not part with: ' + this.meta.kept.map(k => G.Items.get(k).name).join(' and ') + '.'
          : 'At the shrine there is only a chipped sword and a note that says WALK IT BACKWARDS.'
      });
      this.playCutscene(intro, () => this.loadDungeon('cliffs'));
    },
    loadDungeon(id, opts) {
      opts = opts || {};
      const legacy = this.run.mode === 'legacy';
      const relicItem = legacy ? this.meta.left[id] : null;
      this.world = new G.World(id, {
        items: this.run.items.slice(),
        mode: this.run.mode,
        ngPlus: legacy,
        maxHealth: this.run.maxHealth,
        relicItem,
        onEvent: (e) => this.onWorldEvent(e)
      });
      this.tutorial = this.world.level.training ? new UI.Tutorial(this.world.level.trainingSteps) : null;
      this.run.dungeon = id;
      this.showControls = Math.max(this.showControls, 1);
      this.saveGame();
      this.state = 'play';

      const pages = id === 'village' ? null : G.Dungeons.get(id).intro.slice();
      if (pages && pages[0]) {
        pages[0].sub = G.Dungeons.get(id).chapter || pages[0].sub;
      }
      if (id === 'village') {
        this.playCutscene([
          { title: G.Dungeons.village.name.toUpperCase(), sub: G.Dungeons.village.chapter || G.Dungeons.village.epithet },
          { text: 'The last switchback ends. Your village is smaller than you remember, and the light in the window is exactly where you left it.' },
          { text: 'The crow leaves your shoulder at the gate and does not follow you in. It has seen this part before.' },
          { text: 'Walk to the door.' }
        ], null, { freeze: true });
        return;
      }
      this.playCutscene(pages, () => {
        if (this.world) this.world.frozen = false;
      }, { freeze: true });
    },

    playCutscene(pages, after, opts) {
      opts = opts || {};
      this.state = 'cutscene';
      this.cutsceneAfter = after || null;
      this.cutscene = new UI.Cutscene(pages, {
        onDone: () => {
          const cb = this.cutsceneAfter;
          this.cutscene = null;
          this.cutsceneAfter = null;
          this.state = 'play';
          if (this.world && !opts.keepFrozen) this.world.frozen = false;
          if (cb) cb();
        }
      });
      if (opts.freeze && this.world) this.world.frozen = true;
    },

    onWorldEvent(e) {
      if (!this.run) return;
      if (e.type === 'bossStart') {
        UI.bossBar.reveal = 0;
        this.showControls = 0;
        UI.whisper(G.Story.bossWhisper(this.run.dungeon));
      } else if (e.type === 'bossDefeated') {
        const d = G.Dungeons.get(this.run.dungeon);
        const pages = d.outro.slice();
        if (this.run.mode === 'legacy') {
          pages.push({ text: 'Something glints on the altar behind him. You already know whose it is.' });
        } else {
          pages.push({ text: 'At the far end of the hall, the altar waits. You know what it is for.' });
        }
        this.playCutscene(pages, () => {
          if (this.world) {
            this.world.frozen = false;
            UI.toast(this.run.mode === 'legacy' ? 'THE ALTAR REMEMBERS' : 'THE ALTAR CALLS', { color: '#c9a227' });
          }
        });
      } else if (e.type === 'altar') {
        this.openFarewell();
      } else if (e.type === 'memory') {
        this.openMemory(e.memory);
      } else if (e.type === 'whisper') {
        UI.whisper(e.text);
      } else if (e.type === 'relicTaken') {
        this.onRelicTaken(e.item);
      } else if (e.type === 'playerDeath') {
        this.state = 'death';
        this.deathTimer = 0;
        UI.death.reset();
        this.run.deaths++;
        this.saveGame();
      } else if (e.type === 'villageEnd') {
        this.finishJourney();
      }
    },
    /* ---------------- memories ---------------- */

    openMemory(memory) {
      if (!memory) return;
      if (this.world) {
        this.world.frozen = true;
        this.world.inputEnabled = false;
      }
      this.state = 'memory';
      this.memory = new UI.Memory(memory, () => {
        this.memory = null;
        this.state = 'play';
        if (this.world) {
          this.world.frozen = false;
          this.world.inputEnabled = true;
        }
        if (this.run) {
          this.run.memories = this.run.memories || [];
          if (this.run.memories.indexOf(memory.id) < 0) this.run.memories.push(memory.id);
          this.saveGame();
        }
        UI.toast('MEMORY KEPT · ' + (memory.title || ''), { color: '#c9a227', life: 3 });
        G.Audio.sfx('relic', { volume: 0.45 });
      });
    },

    /* ---------------- the farewell ---------------- */

    openFarewell() {
      if (!this.world) return;
      const d = G.Dungeons.get(this.run.dungeon);
      const nextId = G.Dungeons.nextOf(this.run.dungeon);
      this.world.frozen = true;
      this.world.inputEnabled = false;
      this.state = 'farewell';
      this.farewell = new UI.Farewell({
        items: G.Items.ordered(this.world.player.items),
        player: this.world.player,
        omen: d.omen,
        onChoose: (itemId) => this.afterFarewell(itemId, nextId)
      });
    },

    afterFarewell(itemId, nextId) {
      this.farewell = null;
      if (itemId) {
        const id = this.run.dungeon;
        this.meta.left[id] = itemId;
        this.run.items = this.run.items.filter(x => x !== itemId);
        this.meta.kept = G.Items.allIds().filter(x => this.run.items.indexOf(x) >= 0);
        G.FX.Screen.doFlash('#000000', 0.4);
      }
      const d = G.Dungeons.get(this.run.dungeon);
      const next = nextId ? G.Dungeons.get(nextId) : null;
      const pages = [];
      if (itemId) {
        pages.push({ text: G.Story.reflection(Object.keys(this.meta.left).length) });
      }
      if (next) {
        pages.push({ title: next.name.toUpperCase(), sub: next.epithet });
        pages.push({ text: d.omen });
      } else {
        pages.push({ title: 'THE ROAD HOME', sub: 'the last mile' });
        pages.push({ text: 'The cliffs end. Below, the roofs of the village catch the last of the light.' });
      }
      this.saveGame();
      this.playCutscene(pages, () => {
        if (nextId) {
          this.run.maxHealth = Math.max(76, 100 - 5 * G.Dungeons.order.indexOf(nextId));
          this.loadDungeon(nextId);
        } else {
          this.run.maxHealth = this.world ? this.world.player.maxHealth : 76;
          this.loadDungeon('village');
        }
      });
    },

    /* ---------------- legacy relics ---------------- */

    onRelicTaken(item) {
      if (!item || !this.world) return;
      this.world.frozen = true;
      this.run.items.push(item.id);
      this.run.legacyIndex = (this.run.legacyIndex || 0) + 1;
      this.saveGame();
      const order = G.Dungeons.reverse;
      const idx = order.indexOf(this.run.dungeon);
      const nextId = idx >= 0 && idx + 1 < order.length ? order[idx + 1] : null;
      const pages = [
        { text: item.find },
        { text: `${item.name}. ${item.effect} It fits your hand as though it had been measured.` },
        { text: G.Story.relicEcho(item.id) }
      ];
      if (nextId) {
        const next = G.Dungeons.get(nextId);
        pages.push({ title: next.name.toUpperCase(), sub: next.epithet });
        pages.push({ text: 'The road goes on. You walk it the way he came.' });
      } else {
        pages.push({ title: 'THE ASHEN THRONE', sub: 'the last room of the world' });
        pages.push({ text: 'The Sovereign is awake, and this time he knows your teacher\'s face.' });
      }
      this.playCutscene(pages, () => {
        if (nextId) this.loadDungeon(nextId, { keep: true });
        else this.finishJourney();
      });
    },

    finishJourney() {
      if (this.ending) return;
      const d = G.Dungeons;
      const legacy = this.run.mode === 'legacy';
      const leftCount = Object.keys(this.meta.left).length;
      const memoryCount = (this.run.memories || []).length;
      const stats = [
        `FELL ${this.run.deaths} TIME${this.run.deaths === 1 ? '' : 'S'}   ·   ROAD WALKED ${U.formatTime(this.run.time)}`,
        `RELICS LEFT BEHIND ${leftCount}   ·   CARRIED HOME ${this.run.items.length}   ·   MEMORIES ${memoryCount}/5`,
        legacy ? 'THE APPRENTICE WALKED IT BACKWARDS' : 'THE OLD KNIGHT CAME HOME'
      ];
      let lines;
      if (legacy) {
        lines = G.Story.ngEpilogue(this.run.legacyIndex || 0);
      } else {
        lines = d.finaleFirst.lines.concat(G.Story.epilogue(this.meta, this.run));
      }
      this.state = 'ending';
      this.ending = new UI.Ending({
        title: legacy ? d.finaleNG.title : d.finaleFirst.title,
        lines,
        stats,
        mode: legacy ? 'legacy' : 'first'
      });
      if (!legacy) {
        this.meta.firstCompleted = true;
        this.ngPlusUnlocked = true;
        this.meta.kept = this.run.items.slice(0, 2);
      }
      this.clearSave();
      this.saveMetaOnly();
      G.Audio.playMusic('village');
      G.FX.Screen.to(0);
    },

    saveMetaOnly() {
      try {
        localStorage.setItem(SAVE_KEY, JSON.stringify({
          v: 2,
          run: null,
          meta: this.meta,
          ngPlusUnlocked: this.ngPlusUnlocked
        }));
      } catch (e) {}
    },

    toTitle() {
      this.state = 'title';
      this.world = null;
      this.run = null;
      this.cutscene = null;
      this.farewell = null;
      this.pause = null;
      this.ending = null;
      this.memory = null;
      this.tutorial = null;
      this.checkSave();
      G.FX.Screen.setFade(0);
      G.FX.Screen.vignette = 0.5;
      G.Audio.playMusic('title');
      G.FX.Particles.clear();
    },
    /* ---------------- update ---------------- */

    update(dt) {
      G.Audio.tick();
      UI.updateToasts(dt);
      UI.updateWhisper(dt);
      this.showControls = Math.max(0, this.showControls - dt * 0.06);

      if (G.Input.justPressed('mute')) {
        const m = G.Audio.toggleMute();
        UI.toast(m ? 'SOUND OFF' : 'SOUND ON', { color: '#8a7c5f', life: 1.4 });
      }

      if (this.state === 'title') {
        const cmd = UI.title.update(dt, this);
        if (cmd === 'new') this.startFirstRun();
        else if (cmd === 'continue') this.continueRun();
        else if (cmd === 'ngplus') this.startNgPlus();
        G.FX.Screen.update(dt);
        return;
      }

      if (this.state === 'cutscene') {
        if (this.cutscene) this.cutscene.update(dt);
        G.FX.Particles.update(dt);
        G.FX.Screen.update(dt);
        return;
      }

      if (this.state === 'farewell') {
        if (this.farewell) {
          this.farewell.update(dt);
          if (this.farewell && this.farewell.done) {
            this.farewell = null;
          }
        }
        G.FX.Screen.update(dt);
        return;
      }

      if (this.state === 'memory') {
        if (this.memory) this.memory.update(dt);
        G.FX.Screen.update(dt);
        return;
      }

      if (this.state === 'pause') {
        if (this.pause) {
          const cmd = this.pause.update(dt);
          if (cmd === 'resume') this.closePause();
          else if (cmd === 'title') {
            this.pause = null;
            this.toTitle();
          }
        }
        G.FX.Screen.update(dt);
        return;
      }

      if (this.state === 'death') {
        const cmd = UI.death.update(dt);
        this.deathTimer += dt;
        G.FX.Particles.update(dt);
        G.FX.Screen.update(dt);
        if (cmd === 'respawn' && this.world) {
          this.world.respawn();
          this.state = 'play';
        }
        return;
      }

      if (this.state === 'ending') {
        if (this.ending) {
          const cmd = this.ending.update(dt);
          if (cmd === 'ngplus') {
            this.ending = null;
            this.startNgPlus();
          } else if (cmd === 'title') {
            this.ending = null;
            this.toTitle();
          }
        }
        G.FX.Screen.update(dt);
        return;
      }

      // play
      if (G.Input.justPressed('pause')) {
        this.openPause();
        G.Input.consume('pause');
        return;
      }
      if (this.run) this.run.time += dt;
      if (this.tutorial) this.tutorial.update(dt, this.world);
      if (this.world) {
        const hit = G.FX.Screen.hitstop > 0;
        this.world.update(hit ? dt * 0.18 : dt);
      }
      G.FX.Screen.update(dt);
    },

    openPause() {
      if (!this.world) return;
      this.state = 'pause';
      this.pause = new UI.Pause({
        player: this.world.player,
        world: this.world,
        memories: (this.run && this.run.memories) || []
      });
      G.Audio.fadeMusic(0.14, 0.4);
      G.Input.consume('confirm');
      G.Input.consume('pause');
    },

    closePause() {
      this.pause = null;
      this.state = 'play';
      G.Audio.fadeMusic(0.5, 0.6);
      G.Input.consume('pause');
      G.Input.consume('cancel');
    },

    /* ---------------- draw ---------------- */

    draw() {
      // Paint into the 2x HD scene. WebGPU (or the 2D fallback) presents it.
      const ctx = G.Gfx ? G.Gfx.beginFrame() : this.ctx;
      if (!ctx) return;
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, W, H);

      if (this.state === 'title') {
        G.Gfx && G.Gfx.setMood(G.Dungeons.get('cliffs').theme, { bloom: 0.42, grain: 0.8 });
        UI.title.draw(ctx, this);
      } else {
        if (this.world) this.world.draw(ctx);
        else if (this.state === 'cutscene' || this.state === 'ending' || this.state === 'memory') {
          G.Backdrop.drawDream(ctx, this.cutscene ? this.cutscene.time || 0 : (G.Gfx && G.Gfx.time) || 0, G.Dungeons.get('cliffs').theme);
        }
        const wcTheme = this.world ? this.world.level.dungeon.theme : G.Dungeons.get('cliffs').theme;
        if (G.FX.Screen.drawWatercolor) G.FX.Screen.drawWatercolor(ctx, wcTheme);

        if (this.world) {
          if (this.state !== 'death' && this.state !== 'pause' && this.state !== 'memory' && this.state !== 'ending') {
            UI.hud.draw(ctx, this.world, this);
            UI.bossBar.draw(ctx, this.world);
          }
        }
        if (this.state === 'play' || this.state === 'cutscene') UI.drawWhisper(ctx);
        if (this.tutorial && this.state === 'play') this.tutorial.draw(ctx);
        UI.drawToasts(ctx);
        if (this.state === 'cutscene' && this.cutscene) this.cutscene.draw(ctx);
        if (this.state === 'farewell' && this.farewell) this.farewell.draw(ctx);
        if (this.state === 'pause' && this.pause) this.pause.draw(ctx);
        if (this.state === 'death') UI.death.draw(ctx);
        if (this.state === 'memory' && this.memory) this.memory.draw(ctx);
        if (this.state === 'ending' && this.ending) this.ending.draw(ctx);
      }

      G.FX.Screen.drawOverlay(ctx);
      if (this.state === 'play') G.FX.Screen.drawGrain(ctx);

      if (G.Audio.muted && this.state !== 'title') {
        UI.text(ctx, 'SOUND OFF', W - 20, H - 14, {
          size: 8.5, spacing: 1.6, align: 'right', color: 'rgba(232,223,205,0.3)', font: 'ui-monospace, monospace'
        });
      }
    }
  };

  /* ---------------- boot & loop ---------------- */

  let last = 0;
  let started = false;

  function startAudio() {
    if (started) return;
    started = true;
    const boot = document.getElementById('boot');
    if (boot) {
      boot.classList.add('hidden');
      setTimeout(() => { if (boot.parentNode) boot.parentNode.removeChild(boot); }, 300);
    }
    try {
      G.Audio.init();
      G.Audio.resume();
      G.Audio.playMusic(Game.state === 'title' ? 'title' : 'throne');
    } catch (err) {
      console.warn('Audio could not start; continuing without sound.', err);
    }
    G.Input.pressed = Object.create(null);
  }

  function loop(now) {
    if (!last) last = now;
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;
    try {
      Game.update(dt);
      Game.draw();
      if (G.Gfx) G.Gfx.present(dt);
    } catch (err) {
      console.error(err);
    }
    G.Input.endFrame();
    requestAnimationFrame(loop);
  }

  function boot() {
    const canvas = document.getElementById('game');
    if (!canvas) return;
    G.Gfx.init(canvas);
    const ctx = G.Gfx.sceneCtx || canvas.getContext('2d', { alpha: false });
    if (!ctx) {
      if (window.__bootError) window.__bootError('Canvas 2D is not available in this browser.');
      return;
    }
    try {
      Game.init(canvas, ctx);
    } catch (err) {
      console.error(err);
      if (window.__bootError) window.__bootError(err.message || String(err));
      return;
    }
    // SVG sprites stream in; vector art is shown until each one is decoded.
    if (G.Sprites) G.Sprites.load();
    window.addEventListener('keydown', startAudio);
    window.addEventListener('pointerdown', startAudio);
    window.addEventListener('blur', () => { last = 0; });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) last = 0; });

    // test / debug hooks
    window.__CROWS = {
      game: Game,
      gfx: G.Gfx,
      sprites: G.Sprites,
      get renderer() { return G.Gfx ? G.Gfx.mode : 'none'; },
      get spriteCount() { return G.Sprites ? G.Sprites.loaded : 0; },
      jump(id, opts) {
        opts = opts || {};
        Game.run = {
          mode: opts.mode || 'first',
          dungeon: id,
          items: opts.items || G.Items.allIds(),
          maxHealth: opts.maxHealth || 100,
          deaths: opts.deaths || 0,
          time: opts.time || 0,
          legacyIndex: 0
        };
        if (opts.meta) Game.meta = opts.meta;
        Game.ending = null;
        Game.farewell = null;
        Game.pause = null;
        Game.loadDungeon(id);
        Game.cutscene = null;
        Game.cutsceneAfter = null;
        Game.state = 'play';
        if (Game.world) Game.world.frozen = false;
        return Game.world;
      },
      fight() {
        const w = Game.world;
        if (!w) return;
        const a = w.level.bossArena;
        if (a) {
          w.player.x = a.x + 70;
          w.player.y = G.Level.GROUND_Y - 70;
          w.player.vx = 0; w.player.vy = 0;
        }
        return w;
      },
      win() {
        const w = Game.world;
        if (!w) return;
        Game.state = 'play';
        Game.cutscene = null;
        Game.cutsceneAfter = null;
        w.bossStarted = true;
        w.bossDefeated = true;
        w.bossReported = true;
        w.frozen = false;
        if (w.boss) {
          w.boss.intro = 0;
          w.boss.transition = 0;
          w.boss.health = 1;
          w.boss.hurt(9999, w.player.cx, {});
        }
        if (w.level.altar) w.level.altar.ready = true;
        if (w.level.gate) { w.level.gate.closed = false; w.level.gate.anim = 0; }
        w.refreshSolids();
        w.player.bossLock = null;
        return w;
      },
      altar() {
        const w = Game.world;
        if (!w || !w.level.altar) return;
        w.player.x = w.level.altar.x - 34;
        w.player.y = G.Level.GROUND_Y - 70;
        w.player.vx = 0; w.player.vy = 0;
        w.level.altar.ready = true;
        w.bossDefeated = true;
        w.bossReported = true;
        w.frozen = false;
        w.player.bossLock = null;
        Game.openFarewell();
      },
      village() {
        const w = Game.world;
        const items = w ? w.player.items.slice(0, 2) : ['blade'];
        Game.run = {
          mode: Game.run ? Game.run.mode : 'first',
          dungeon: 'village',
          items,
          maxHealth: 76,
          deaths: Game.run ? Game.run.deaths : 0,
          time: Game.run ? Game.run.time : 0,
          legacyIndex: 0
        };
        Game.loadDungeon('village');
        Game.cutscene = null;
        Game.cutsceneAfter = null;
        Game.state = 'play';
        if (Game.world) Game.world.frozen = false;
        return Game.world;
      },
      ending(legacy) {
        if (!Game.run) {
          Game.run = { mode: legacy ? 'legacy' : 'first', dungeon: 'village', items: ['blade', 'lantern'], maxHealth: 76, deaths: 2, time: 1830, legacyIndex: 5 };
        }
        Game.run.mode = legacy ? 'legacy' : 'first';
        Game.meta.left = { throne: 'shield', foundry: 'mantle', cistern: 'boots', catacombs: 'lantern', cliffs: 'vial' };
        Game.finishJourney();
      },
      skip() {
        if (Game.cutscene) {
          Game.cutscene.i = Game.cutscene.pages.length - 1;
          Game.cutscene.revealed = 999;
          Game.cutscene.update(0.016);
          Game.cutscene.update(0.016);
        }
      },
      next(i) {
        if (Game.cutscene) {
          Game.cutscene.i = Math.min(i, Game.cutscene.pages.length - 1);
          Game.cutscene.revealed = 999;
        }
      },
      setItems(ids) {
        if (Game.world) {
          Game.world.player.items = ids.slice();
          Game.world.player.refresh();
          Game.run.items = ids.slice();
        }
        if (Game.run) Game.run.items = ids.slice();
      },
      damage(amount) {
        if (Game.world) Game.world.player.hurt(amount, Game.world.player.cx + 10, { ignoreIframes: true });
      },
      give(itemId) {
        if (Game.world) {
          Game.world.player.items.push(itemId);
          Game.world.player.refresh();
        }
      }
    };

    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  G.Game = Game;
})(window.G);

