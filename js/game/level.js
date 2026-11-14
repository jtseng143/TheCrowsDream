/* Level generation and terrain rendering. */
(function (G) {
  'use strict';
  const U = G.U, W = 960;

  const GROUND_Y = 430;
  const LEVEL_H = 620;
  const CHAMBER_W = 820;
  const ARENA_W = 1200;

  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function makePlatform(x, y, w, h, kind) {
    return { x, y, w, h, kind: kind || 'stone' };
  }

  const Level = {
    GROUND_Y,
    LEVEL_H,
    CHAMBER_W,

    build(id, opts) {
      opts = opts || {};
      const dungeon = (id === 'village') ? G.Dungeons.village : G.Dungeons.get(id);
      const rng = U.rng(hashStr(id) ^ (opts.seed || 0) ^ (opts.ngPlus ? 0x9e3779b9 : 0));
      const isVillage = id === 'village';
      const isThrone = id === 'throne';
      const TRAIN_W = 1500;
      const chambers = isVillage ? 1 : (isThrone ? 2 : dungeon.chambers);
      const width = isVillage ? 1800 : (isThrone ? TRAIN_W + ARENA_W : (chambers - 1) * CHAMBER_W + ARENA_W);
      const level = {
        id, dungeon,
        mode: opts.mode || 'first',
        rng, width,
        height: LEVEL_H,
        isVillage,
        dark: !!dungeon.dark,
        hazard: dungeon.hazard || 'none',
        training: false,
        trainingSteps: [],
        platforms: [], hazards: [], updrafts: [], decor: [], props: [],
        enemySpawns: [], shrines: [], chambers: [], gate: null,
        altar: null, bossSpawn: null, memories: [], whispers: [],
        spawn: { x: 70, y: GROUND_Y - 60 },
        deathY: LEVEL_H + 120,
        bossArena: null,
        exit: null,
        time: 0
      };

      if (isVillage) { this._buildVillage(level, rng); return level; }

      const theme = dungeon.theme;
      if (isThrone) {
        level.training = level.mode !== 'legacy';
        level.chambers.push({ start: 0, end: TRAIN_W, boss: false, training: true });
        this._buildApproach(level, dungeon, 0, TRAIN_W, rng);
        level.shrines.push({ x: 64, y: GROUND_Y, active: false, lit: 0 });
        level.chambers.push({ start: TRAIN_W, end: width, boss: true });
        this._buildArena(level, dungeon, TRAIN_W, width, rng);
        level.shrines.push({ x: TRAIN_W + 92, y: GROUND_Y, active: false, lit: 0 });
      } else {
        for (let c = 0; c < chambers; c++) {
          const start = c * CHAMBER_W;
          const isBoss = c === chambers - 1;
          const end = isBoss ? width : start + CHAMBER_W;
          level.chambers.push({ start, end, boss: isBoss });
          if (isBoss) this._buildArena(level, dungeon, start, end, rng);
          else this._buildChamber(level, dungeon, start, end, rng, c);
          level.shrines.push({
            x: start + (isBoss ? 92 : 64),
            y: GROUND_Y, active: false, lit: 0
          });
        }
      }

      level.props.push({ type: 'banner', x: 40, y: GROUND_Y - 210, w: 44, h: 170, color: theme.accent });
      level.props.push({ type: 'statue', x: 24, y: GROUND_Y - 96, h: 96 });
      if (level.altar) level.altar.x = width - 132;

      // story: whispers triggered by distance, one memory to find per dungeon
      if (G.Story) {
        const wl = G.Story.whispersFor(id);
        level.whispers = wl.map(w => ({ x: w.at * width, text: w.text, fired: false }));
        const memory = G.Story.memoryFor(id, level.mode);
        if (memory) {
          let mx = width * 0.42;
          if (id === 'throne') {
            mx = 1500 + 420;
          } else {
            const chamber = level.chambers.length > 1 ? level.chambers[1] : level.chambers[0];
            mx = chamber.start + (chamber.end - chamber.start) * 0.52;
          }
          let tries = 0;
          while (tries++ < 40) {
            const onGround = level.platforms.some(p => p.y === GROUND_Y && mx > p.x + 30 && mx < p.x + p.w - 30);
            if (onGround) break;
            mx += 26;
            if (mx > width - 160) mx = width * 0.3;
          }
          level.memories.push({
            x: mx, y: GROUND_Y - 92, phase: rng() * 6.28,
            story: memory, taken: false, hint: 0,
            requiresBoss: id === 'throne'
          });
        }
      }
      return level;
    },

    _buildVillage(level, rng) {
      level.width = 1800;
      level.platforms.push(makePlatform(0, GROUND_Y, 1800, 220, 'grass'));
      const xs = [250, 500, 760, 1020, 1270, 1470];
      xs.forEach((x, i) => {
        const home = i === xs.length - 1;
        level.props.push({
          type: 'house', x, y: GROUND_Y,
          w: home ? 190 : 140, h: home ? 128 : 104 + (i % 3) * 10,
          phase: i * 1.7, home
        });
      });
      level.props.push({ type: 'gate', x: 52, y: GROUND_Y });
      level.props.push({ type: 'tree', x: 200, y: GROUND_Y, s: 0.8 });
      level.props.push({ type: 'tree', x: 1680, y: GROUND_Y, s: 0.8 });
      level.props.push({ type: 'well', x: 880, y: GROUND_Y });
      level.props.push({ type: 'bench', x: 1412, y: GROUND_Y });
      for (const lx of [180, 420, 660, 900, 1150, 1390, 1690]) {
        level.props.push({ type: 'lamp', x: lx, y: GROUND_Y, phase: rng() * 6.28 });
      }
      for (let x = 330; x < 1400; x += 320) {
        level.props.push({ type: 'fence', x, y: GROUND_Y, w: 150 });
      }
      for (let i = 0; i < 14; i++) {
        level.props.push({ type: 'tuft', x: 40 + rng() * 1720, y: GROUND_Y, s: 0.7 + rng() * 0.7 });
      }
      level.exit = { x: 1565 };
      level.spawn = { x: 90, y: GROUND_Y - 60 };
      level.altar = null;
    },

    _buildApproach(level, dungeon, start, end, rng) {
      const th = dungeon.theme;
      const gapA = start + 560;
      const gapB = start + 980;
      const gapW = 84;
      // A long, safe processional stair: the last quiet walk before the throne.
      level.platforms.push(makePlatform(start, GROUND_Y, gapA - start, 220, 'stone'));
      level.platforms.push(makePlatform(gapA + gapW, GROUND_Y, gapB - (gapA + gapW), 220, 'brick'));
      level.platforms.push(makePlatform(gapB + gapW, GROUND_Y, end - (gapB + gapW), 220, 'stone'));
      // shallow catch-basins instead of lethal pits
      level.platforms.push(makePlatform(gapA - 2, GROUND_Y + 58, gapW + 4, 150, 'basin'));
      level.platforms.push(makePlatform(gapB - 2, GROUND_Y + 58, gapW + 4, 150, 'basin'));

      level.platforms.push(makePlatform(start + 390, GROUND_Y - 96, 118, 16, 'ledge'));
      level.platforms.push(makePlatform(start + 860, GROUND_Y - 118, 104, 16, 'ledge'));
      level.platforms.push(makePlatform(start + 1210, GROUND_Y - 86, 126, 16, 'ledge'));

      // architecture / processional decoration
      for (const ax of [start + 150, start + 620, start + 1080, start + 1410]) {
        level.props.push({ type: 'arch', x: ax, y: GROUND_Y + 4, w: 286, h: 372, phase: rng() * 6.28 });
      }
      level.props.push({ type: 'window', x: start + 350, y: GROUND_Y - 250, w: 154, h: 154, phase: rng() * 6.28 });
      level.props.push({ type: 'window', x: start + 900, y: GROUND_Y - 266, w: 172, h: 172, phase: rng() * 6.28 });
      level.props.push({ type: 'banner', x: start + 84, y: GROUND_Y - 238, w: 40, h: 182, color: th.accent });
      level.props.push({ type: 'banner', x: start + 1360, y: GROUND_Y - 238, w: 40, h: 182, color: th.accent });
      level.props.push({ type: 'statue', x: start + 300, y: GROUND_Y - 96, h: 96 });
      level.props.push({ type: 'statue', x: start + 1180, y: GROUND_Y - 96, h: 96 });
      for (const tx of [start + 220, start + 500, start + 780, start + 1040, start + 1300, start + 1460]) {
        level.props.push({ type: 'torch', x: tx, y: GROUND_Y - 190, phase: rng() * 6.28 });
      }

      // training effigies (they never strike back)
      for (const dx of [start + 700, start + 1120, start + 1280]) {
        level.enemySpawns.push({ x: dx, y: GROUND_Y - 40, type: 'dummy', champ: 0 });
      }
      // one frail wraith after the guard/dash lesson, so real telegraphs can be practised
      level.enemySpawns.push({ x: start + 1360, y: GROUND_Y - 40, type: 'wraith', champ: 0, frail: true });

      level.spawn = { x: start + 86, y: GROUND_Y - 60 };
      level.trainingSteps = [
        {
          id: 'move', x: start + 96, key: 'A / D', title: 'MOVE',
          body: 'A / D or the arrow keys — walk the last road.',
          hint: 'Walk a few steps', action: 'move'
        },
        {
          id: 'jump', x: start + 330, key: 'SPACE', title: 'JUMP',
          body: 'SPACE to leap. The Feather grants a second jump.',
          hint: 'Jump once', action: 'jump'
        },
        {
          id: 'strike', x: start + 650, key: 'J / Z', title: 'STRIKE',
          body: 'Strike the effigy; three hits chain into a heavy third.',
          hint: 'Hit the training effigy', action: 'attack'
        },
        {
          id: 'guard', x: start + 1100, key: 'K / X', title: 'GUARD',
          body: 'Hold K. The Shield turns aside most blows.',
          hint: 'Raise your guard', action: 'guard'
        },
        {
          id: 'dash', x: start + 1200, key: 'L / SHIFT', title: 'DASH',
          body: 'Dash through danger. It costs stamina.',
          hint: 'Dash once', action: 'dash'
        },
        {
          id: 'heal', x: start + 1290, key: 'H / Q', title: 'DRAUGHT',
          body: 'Drink from the Vial to mend wounds.',
          hint: 'Take a draught if you are hurt', action: 'heal'
        },
        {
          id: 'boss', x: start + 1440, key: '→', title: 'THE SOVEREIGN',
          body: 'Read the ring and the attack name before you answer.',
          hint: 'Cross the threshold when ready', action: 'gate'
        }
      ];
    },

    _buildArena(level, dungeon, start, end, rng) {
      const gateX = start + 132;
      level.gate = { x: gateX, y: 0, w: 22, h: GROUND_Y, closed: false, anim: 0 };
      // entry landing before the gate
      level.platforms.push(makePlatform(start, GROUND_Y, gateX - start - 2, 220, 'stone'));
      // arena floor: continuous, with two raised ledges
      level.platforms.push(makePlatform(gateX - 4, GROUND_Y, end - gateX + 4, 220, 'stone'));
      level.bossArena = { x: gateX, w: end - gateX - 40 };
      level.platforms.push(makePlatform(start + 220, GROUND_Y - 108, 120, 16, 'ledge'));
      level.platforms.push(makePlatform(end - 210, GROUND_Y - 108, 120, 16, 'ledge'));
      level.bossSpawn = { x: end - 260, y: GROUND_Y - 70 };
      level.altar = { x: end - 132, y: GROUND_Y, kind: 'altar', ready: false, glow: 0 };
      level.props.push({ type: 'banner', x: end - 300, y: GROUND_Y - 232, w: 36, h: 196, color: dungeon.theme.accent });
      level.props.push({ type: 'banner', x: end - 356, y: GROUND_Y - 232, w: 36, h: 196, color: dungeon.theme.accent });
      level.props.push({ type: 'throne', x: end - 150, y: GROUND_Y });
      level.props.push({ type: 'arch', x: start + 230, y: GROUND_Y + 4, w: 286, h: 380, alpha: 0.22, phase: rng() * 6.28 });
      level.props.push({ type: 'arch', x: end - 430, y: GROUND_Y + 4, w: 300, h: 400, alpha: 0.22, phase: rng() * 6.28 });
      level.props.push({ type: 'window', x: start + 520, y: GROUND_Y - 280, w: 166, h: 166, phase: rng() * 6.28 });
      level.props.push({ type: 'window', x: end - 640, y: GROUND_Y - 280, w: 166, h: 166, phase: rng() * 6.28 });
      for (let i = 0; i < 6; i++) {
        level.props.push({ type: 'rubble', x: gateX + U.rand(rng, 20, end - gateX - 120), y: GROUND_Y, s: U.rand(rng, 8, 22) });
      }
    },
    _buildChamber(level, dungeon, start, end, rng, idx) {
      const hazard = dungeon.hazard;
      let x = start + 8;
      const segs = [];
      const edge = end - 26;
      while (x < edge) {
        const segW = Math.min(edge - x, U.rand(rng, 170, 300));
        if (segW < 60) break;
        level.platforms.push(makePlatform(x, GROUND_Y, segW, 220, idx === 0 ? 'stone' : (rng() < 0.3 ? 'brick' : 'stone')));
        segs.push({ x, w: segW, y: GROUND_Y });
        x += segW;
        if (x >= edge - 60) break;

        const roll = rng();
        let gapW;
        if (hazard === 'wind') gapW = U.rand(rng, 84, 112);
        else if (hazard === 'water' || hazard === 'fire') gapW = U.rand(rng, 76, 120);
        else gapW = roll < 0.52 ? 0 : U.rand(rng, 58, 96);
        if (gapW <= 0) { x += 2; continue; }
        if (x + gapW > edge) break;

        const isHazard = (hazard === 'water' || hazard === 'fire');
        if (isHazard) {
          level.hazards.push({
            x, y: GROUND_Y - 10, w: gapW, h: 92,
            kind: hazard, phase: rng() * 6.28
          });
          level.platforms.push(makePlatform(x - 2, GROUND_Y + 54, gapW + 4, 160, 'basin'));
        } else if (hazard === 'wind') {
          level.updrafts.push({ x: x + 6, y: 110, w: gapW - 12, h: 390 });
        }
        x += gapW;
      }

      // standing pools carved into longer floor segments
      if (hazard === 'water' || hazard === 'fire') {
        for (const s of segs) {
          if (s.w < 220) continue;
          if (rng() > 0.55) continue;
          const plat = level.platforms.find(pp => Math.abs(pp.x - s.x) < 0.5 && pp.y === GROUND_Y);
          if (!plat) continue;
          const pw = U.rand(rng, 70, 104);
          const off = U.rand(rng, 56, s.w - pw - 56);
          const rightX = s.x + off + pw;
          plat.w = off;
          level.platforms.push(makePlatform(rightX, GROUND_Y, s.x + s.w - rightX, 220, 'stone'));
          level.hazards.push({
            x: s.x + off, y: GROUND_Y - 12, w: pw, h: 96,
            kind: hazard, phase: rng() * 6.28
          });
          level.platforms.push(makePlatform(s.x + off - 2, GROUND_Y + 54, pw + 4, 160, 'basin'));
        }
      }

      const ledges = U.randInt(rng, 2, 4);
      for (let i = 0; i < ledges; i++) {
        const w = U.rand(rng, 74, 142);
        const slot = (CHAMBER_W - 180) / ledges;
        const lx = U.clamp(start + 80 + i * slot + U.rand(rng, -20, 30), start + 40, end - w - 30);
        const ly = GROUND_Y - (i % 2 === 0 ? 84 : 152);
        level.platforms.push(makePlatform(lx, ly, w, 16, 'ledge'));
        if (rng() < 0.3) level.props.push({ type: 'urn', x: lx + w * 0.5, y: ly, bob: rng() * 6 });
      }

      for (let tx = start + 130; tx < end - 60; tx += U.rand(rng, 190, 260)) {
        level.props.push({
          type: dungeon.id === 'foundry' ? 'vent' : 'torch',
          x: tx, y: GROUND_Y - 190, phase: rng() * 6.28
        });
      }

      // intricate gothic architecture between the practical props
      let archX = start + 110 + U.rand(rng, 0, 70);
      while (archX < end - 90) {
        const ah = U.rand(rng, 300, 392);
        level.props.push({
          type: 'arch', x: archX, y: GROUND_Y + 4,
          w: ah * 0.7, h: ah, alpha: 0.18 + rng() * 0.1, phase: rng() * 6.28
        });
        if (rng() < 0.55) {
          level.props.push({
            type: 'window', x: archX + U.rand(rng, -30, 30), y: GROUND_Y - U.rand(rng, 238, 286),
            w: U.rand(rng, 128, 172), h: 0, phase: rng() * 6.28
          });
          const wp = level.props[level.props.length - 1];
          wp.h = wp.w;
        }
        archX += U.rand(rng, 290, 410);
      }

      const bones = U.randInt(rng, 2, 5);
      for (let i = 0; i < bones; i++) {
        level.props.push({
          type: 'bones',
          x: U.rand(rng, start + 40, end - 40),
          y: GROUND_Y - U.rand(rng, 0, 10),
          s: U.rand(rng, 0.7, 1.3),
          flip: rng() < 0.5
        });
      }

      const types = dungeon.enemyTypes.length ? dungeon.enemyTypes : ['wraith'];
      const count = dungeon.dark ? 2 : 3;
      const used = [];
      const safe = (ex) => {
        const grounded = level.platforms.some(pp => pp.y === GROUND_Y && ex > pp.x + 26 && ex < pp.x + pp.w - 26);
        const hazard = level.hazards.some(h => ex > h.x - 16 && ex < h.x + h.w + 16);
        return grounded && !hazard;
      };
      for (let i = 0; i < count; i++) {
        let ex = start + 100;
        let tries = 0;
        while (tries++ < 24) {
          const seg = segs[U.randInt(rng, 0, Math.max(0, segs.length - 1))];
          if (!seg) break;
          const cand = seg.x + U.rand(rng, 30, Math.max(40, seg.w - 30));
          if (safe(cand) && !used.some(u => Math.abs(u - cand) < 120)) { ex = cand; break; }
        }
        if (!safe(ex)) continue;
        used.push(ex);
        level.enemySpawns.push({
          x: ex, y: GROUND_Y - 40,
          type: types[(i + idx) % types.length],
          champ: idx
        });
      }
    },
    /* ---------- rendering ---------- */

    drawWall(ctx, level, cam, time) {
      const th = level.dungeon.theme;
      for (const p of level.props) {
        if ((p.type === 'arch' || p.type === 'window') &&
            (p.x < cam.x - 420 || p.x > cam.x + 1380)) continue;
        if (p.type === 'arch' && G.Sprites) {
          if (G.Sprites.draw(ctx, 'arch-gothic', p.x, p.y + 2, p.w, p.h, { alpha: p.alpha || 0.26 })) continue;
        }
        if (p.type === 'window' && G.Sprites) {
          const wg = ctx.createRadialGradient(p.x, p.y + p.h * 0.5, 2, p.x, p.y + p.h * 0.5, p.w * 0.8);
          wg.addColorStop(0, 'rgba(255,205,140,0.10)');
          wg.addColorStop(1, 'rgba(255,205,140,0)');
          ctx.fillStyle = wg;
          ctx.fillRect(p.x - p.w, p.y - p.h * 0.4, p.w * 2, p.h * 1.8);
          if (G.Sprites.draw(ctx, 'rose-window', p.x, p.y + p.h, p.w, p.h, { alpha: 0.52 })) continue;
        }
        if (p.type === 'banner' && G.Sprites) {
          if (G.Sprites.draw(ctx, 'banner', p.x + p.w / 2, p.y + p.h, p.w + 10, p.h + 6, { alpha: 0.95 })) continue;
        }
        if (p.type === 'statue' && G.Sprites) {
          const h = p.h || 96;
          if (G.Sprites.draw(ctx, 'statue', p.x + h * 0.2, p.y + h + 2, h * 0.62, h * 1.08, { alpha: 0.8 })) continue;
        }
        if (p.type === 'throne' && G.Sprites) {
          if (G.Sprites.draw(ctx, 'throne', p.x, p.y + 3, 172, 172, { alpha: 0.95 })) continue;
        }
        if (p.type === 'gate' && G.Sprites) {
          if (G.Sprites.draw(ctx, 'gate', p.x + 24, p.y + 2, 160, 190, { alpha: 0.9 })) continue;
        }
        if (p.type === 'banner') {
          ctx.save();
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(p.x + p.w / 2 - 1, p.y - 20, 2, 22);
          const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
          g.addColorStop(0, U.rgba(p.color, 0.30));
          g.addColorStop(1, U.rgba(p.color, 0.05));
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + p.w, p.y);
          ctx.lineTo(p.x + p.w, p.y + p.h);
          ctx.lineTo(p.x + p.w / 2, p.y + p.h - 18);
          ctx.lineTo(p.x, p.y + p.h);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = U.rgba(p.color, 0.2);
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = U.rgba(p.color, 0.16);
          ctx.beginPath();
          ctx.arc(p.x + p.w / 2, p.y + p.h * 0.4, p.w * 0.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'statue') {
          ctx.save();
          const baseY = p.y + p.h;
          ctx.fillStyle = 'rgba(10,9,8,0.55)';
          ctx.fillRect(p.x, baseY - p.h, p.h * 0.34, p.h);
          ctx.fillRect(p.x - 4, baseY - 10, p.h * 0.34 + 8, 10);
          ctx.beginPath();
          ctx.arc(p.x + p.h * 0.17, baseY - p.h - 8, p.h * 0.1, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(p.x + p.h * 0.06, baseY - p.h * 0.62, p.h * 0.22, p.h * 0.16);
          ctx.restore();
        } else if (p.type === 'torch' || p.type === 'vent') {
          const isVent = p.type === 'vent';
          const fl = 0.75 + Math.sin(time * 6 + p.phase) * 0.18 + Math.sin(time * 13.7 + p.phase) * 0.07;
          if (!isVent) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(p.x - 2, p.y, 4, 26);
            ctx.fillRect(p.x - 7, p.y - 4, 14, 5);
          }
          const g = ctx.createRadialGradient(p.x, p.y - 4, 1, p.x, p.y - 4, 74 * fl);
          g.addColorStop(0, U.rgba(isVent ? '#ffb15c' : th.light, 0.32));
          g.addColorStop(0.4, U.rgba(isVent ? '#ff7a2a' : th.light, 0.1));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y - 4, 74 * fl, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isVent ? '#ff9a3c' : th.glow;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - 7, (isVent ? 5 : 3.4) * fl, (isVent ? 11 : 8) * fl, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,244,214,0.85)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y - 6, 1.8, 4.4 * fl, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'throne') {
          ctx.save();
          const x = p.x, y = p.y;
          ctx.fillStyle = 'rgba(12,8,10,0.85)';
          ctx.fillRect(x - 40, y - 6, 80, 12);
          ctx.fillRect(x - 34, y - 96, 68, 90);
          ctx.fillRect(x - 44, y - 132, 88, 40);
          ctx.fillStyle = 'rgba(201,162,39,0.18)';
          ctx.fillRect(x - 34, y - 96, 68, 4);
          ctx.fillRect(x - 44, y - 132, 88, 4);
          ctx.fillStyle = 'rgba(226,112,63,0.5)';
          ctx.beginPath();
          ctx.arc(x, y - 66, 12 + Math.sin(time) * 2, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (p.type === 'gate') {
          ctx.save();
          ctx.fillStyle = 'rgba(12,10,9,0.9)';
          ctx.fillRect(p.x - 26, p.y - 176, 16, 176);
          ctx.fillRect(p.x + 74, p.y - 176, 16, 176);
          ctx.fillRect(p.x - 34, p.y - 196, 132, 22);
          ctx.fillStyle = U.rgba('#c9a227', 0.5);
          ctx.fillRect(p.x - 34, p.y - 196, 132, 4);
          ctx.restore();
        } else if (p.type === 'well') {
          ctx.save();
          ctx.fillStyle = 'rgba(16,12,10,0.95)';
          ctx.fillRect(p.x - 30, p.y - 46, 60, 46);
          ctx.fillRect(p.x - 36, p.y - 54, 72, 10);
          ctx.fillRect(p.x - 26, p.y - 130, 8, 80);
          ctx.fillRect(p.x + 18, p.y - 130, 8, 80);
          ctx.fillRect(p.x - 34, p.y - 138, 68, 10);
          ctx.restore();
        }
      }
    },
    drawTerrain(ctx, level, cam, time) {
      const th = level.dungeon.theme;
      const left = cam.x - 80, right = cam.x + 1040;
      const edgeLight = U.mix(th.edge, '#ffffff', 0.4);
      for (const p of level.platforms) {
        if (p.x > right || p.x + p.w < left) continue;
        const top = p.y;

        if (p.kind === 'grass') {
          const g = ctx.createLinearGradient(0, top, 0, top + 200);
          g.addColorStop(0, '#4b3a2a');
          g.addColorStop(0.18, '#36291e');
          g.addColorStop(1, '#100c0a');
          ctx.fillStyle = g;
          ctx.fillRect(p.x, top, p.w, 220);
          ctx.strokeStyle = 'rgba(0,0,0,0.16)';
          ctx.lineWidth = 1;
          for (let sy = top + 30; sy < top + 200; sy += 32) {
            ctx.beginPath();
            for (let sx = p.x; sx <= p.x + p.w; sx += 44) {
              const yy = sy + Math.sin(sx * 0.01 + sy) * 3;
              if (sx === p.x) ctx.moveTo(sx, yy); else ctx.lineTo(sx, yy);
            }
            ctx.stroke();
          }
          const gg = ctx.createLinearGradient(0, top - 9, 0, top + 5);
          gg.addColorStop(0, '#748a54');
          gg.addColorStop(1, '#33422a');
          ctx.fillStyle = gg;
          ctx.fillRect(p.x, top - 8, p.w, 12);
          ctx.fillStyle = 'rgba(176,196,132,0.35)';
          ctx.fillRect(p.x, top - 8, p.w, 1.4);
          ctx.strokeStyle = 'rgba(82,104,62,0.5)';
          ctx.lineWidth = 1.2;
          for (let bx = Math.max(p.x + 4, cam.x - 20); bx < Math.min(p.x + p.w, cam.x + 1040); bx += 13) {
            const hh = 5 + ((bx * 13) % 11);
            ctx.beginPath();
            ctx.moveTo(bx, top - 5);
            ctx.quadraticCurveTo(bx + 2, top - 5 - hh * 0.6, bx + 4, top - 5 - hh);
            ctx.stroke();
          }
          continue;
        }

        const isLedge = p.kind === 'ledge';
        const visH = isLedge ? p.h : Math.min(p.h, 200);
        const body = ctx.createLinearGradient(0, top, 0, top + visH);
        body.addColorStop(0, U.mix(th.ground, th.edge, 0.3));
        body.addColorStop(0.16, th.ground);
        body.addColorStop(0.62, U.mix(th.ground, '#04050a', 0.62));
        body.addColorStop(1, U.mix(th.ground, '#020308', 0.9));
        ctx.fillStyle = body;
        ctx.fillRect(p.x, top, p.w, visH);

        // rim light
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const rim = ctx.createLinearGradient(0, top - 4, 0, top + 12);
        rim.addColorStop(0, U.rgba(th.glow, 0.22));
        rim.addColorStop(1, U.rgba(th.glow, 0));
        ctx.fillStyle = rim;
        ctx.fillRect(p.x, top - 4, p.w, 16);
        ctx.restore();
        ctx.fillStyle = U.rgba(edgeLight, 0.65);
        ctx.fillRect(p.x, top - 0.5, p.w, 1.3);

        // painterly strata
        const seed = Math.abs(Math.round(p.x * 3 + p.y * 7));
        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 1.1;
        for (let i = 0; i < 3; i++) {
          const sy = top + 20 + i * 24 + (seed % 7);
          if (sy > top + visH - 4) break;
          ctx.beginPath();
          for (let sx = p.x + 6; sx <= p.x + p.w - 4; sx += 26) {
            const yy = sy + Math.sin((sx + seed) * 0.06) * 2.4;
            if (sx === p.x + 6) ctx.moveTo(sx, yy); else ctx.lineTo(sx, yy);
          }
          ctx.stroke();
        }
        ctx.strokeStyle = U.rgba(edgeLight, 0.05);
        for (let i = 0; i < 2; i++) {
          const sy = top + 12 + i * 30;
          ctx.beginPath();
          for (let sx = p.x + 10; sx <= p.x + p.w - 10; sx += 30) {
            const yy = sy + Math.cos((sx + seed) * 0.05) * 2;
            if (sx === p.x + 10) ctx.moveTo(sx, yy); else ctx.lineTo(sx, yy);
          }
          ctx.stroke();
        }

        if (isLedge) {
          // soft underside
          const ug = ctx.createLinearGradient(0, top + p.h, 0, top + p.h + 12);
          ug.addColorStop(0, 'rgba(0,0,0,0.4)');
          ug.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = ug;
          ctx.fillRect(p.x + 2, top + p.h, p.w - 4, 12);
          ctx.strokeStyle = U.rgba(th.edge, 0.28);
          ctx.lineWidth = 1;
          for (let vx = p.x + 12 + (seed % 10); vx < p.x + p.w - 8; vx += 26) {
            const vh = 4 + ((vx * 5) % 9);
            ctx.beginPath();
            ctx.moveTo(vx, top + p.h);
            ctx.lineTo(vx + Math.sin(time * 0.5 + vx) * 1.5, top + p.h + vh);
            ctx.stroke();
          }
        } else {
          // moss and small growth along the lip
          ctx.strokeStyle = U.rgba(th.edge, 0.32);
          ctx.lineWidth = 1.4;
          for (let tx = p.x + 8 + (seed % 12); tx < p.x + p.w - 4; tx += 23) {
            const hh = 4 + ((tx * 7) % 8);
            ctx.beginPath();
            ctx.moveTo(tx, top + 2);
            ctx.quadraticCurveTo(tx + 1, top + 2 + hh * 0.6, tx + 2.5, top + 2 + hh);
            ctx.stroke();
          }
          // rounded shoulder shading at the ends
          ctx.fillStyle = 'rgba(0,0,0,0.15)';
          ctx.fillRect(p.x, top, 3, visH);
          ctx.fillRect(p.x + p.w - 3, top, 3, visH);
        }
      }
    },

    drawHazards(ctx, level, cam, time) {
      const th = level.dungeon.theme;
      const left = cam.x - 80, right = cam.x + 1040;
      const roundTop = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h);
        ctx.closePath();
      };
      for (const hz of level.hazards) {
        if (hz.x + hz.w < left || hz.x > right) continue;
        const surface = hz.y + 6 + Math.sin(time * 2 + hz.phase) * 2.2;
        const hgt = hz.y + hz.h - surface;
        if (hz.kind === 'water') {
          ctx.save();
          roundTop(hz.x, surface, hz.w, hgt, 12);
          ctx.clip();
          const g = ctx.createLinearGradient(0, surface, 0, hz.y + hz.h);
          g.addColorStop(0, U.rgba(th.accent, 0.42));
          g.addColorStop(0.3, U.rgba(U.mix(th.accent, '#0a3a48', 0.55), 0.55));
          g.addColorStop(1, 'rgba(3,16,24,0.92)');
          ctx.fillStyle = g;
          ctx.fillRect(hz.x, surface, hz.w, hgt);
          // caustics
          ctx.strokeStyle = U.rgba(th.glow, 0.16);
          ctx.lineWidth = 1.2;
          for (let i = 0; i < 3; i++) {
            const yy = surface + 14 + i * 20;
            ctx.beginPath();
            for (let x = hz.x; x <= hz.x + hz.w; x += 7) {
              const y2 = yy + Math.sin((x + time * 34 + i * 40) * 0.07) * 3.4;
              if (x === hz.x) ctx.moveTo(x, y2); else ctx.lineTo(x, y2);
            }
            ctx.stroke();
          }
          // suspended light
          ctx.fillStyle = U.rgba(th.glow, 0.2);
          for (let i = 0; i < 4; i++) {
            const px = hz.x + ((i * 37 + time * 9) % hz.w);
            const py = surface + 12 + ((i * 23 + time * 6) % Math.max(10, hgt - 16));
            ctx.beginPath();
            ctx.arc(px, py, 1.1, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
          // surface glow
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const sg = ctx.createLinearGradient(0, surface - 6, 0, surface + 5);
          sg.addColorStop(0, U.rgba(th.glow, 0));
          sg.addColorStop(0.55, U.rgba(th.glow, 0.35));
          sg.addColorStop(1, U.rgba(th.glow, 0));
          ctx.fillStyle = sg;
          ctx.fillRect(hz.x + 2, surface - 6, hz.w - 4, 11);
          ctx.restore();
          ctx.strokeStyle = U.rgba(th.glow, 0.45);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(hz.x + 8, surface);
          ctx.quadraticCurveTo(hz.x + hz.w / 2, surface + Math.sin(time * 2 + hz.phase) * 2, hz.x + hz.w - 8, surface);
          ctx.stroke();
        } else {
          ctx.save();
          roundTop(hz.x, surface, hz.w, hgt, 10);
          ctx.clip();
          const g = ctx.createLinearGradient(0, surface, 0, hz.y + hz.h);
          g.addColorStop(0, U.rgba('#ffd9a0', 0.95));
          g.addColorStop(0.18, U.rgba(th.accent, 0.95));
          g.addColorStop(1, 'rgba(60,14,10,0.95)');
          ctx.fillStyle = g;
          ctx.fillRect(hz.x, surface, hz.w, hgt);
          // molten veins
          ctx.strokeStyle = 'rgba(255,240,200,0.5)';
          ctx.lineWidth = 1.3;
          for (let i = 0; i < 3; i++) {
            const bx = hz.x + ((time * 20 + i * 31 + hz.phase * 12) % hz.w);
            ctx.beginPath();
            ctx.arc(bx, surface + 7 + Math.sin(time * 3 + i) * 2, 2 + Math.sin(time * 5 + i) * 1.2, 0, Math.PI * 2);
            ctx.stroke();
          }
          ctx.restore();
          // heat glow
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const rg = ctx.createRadialGradient(hz.x + hz.w / 2, surface, 4, hz.x + hz.w / 2, surface, Math.max(50, hz.w * 0.9));
          rg.addColorStop(0, U.rgba(th.accent, 0.28));
          rg.addColorStop(1, U.rgba(th.accent, 0));
          ctx.fillStyle = rg;
          ctx.fillRect(hz.x - hz.w * 0.4, surface - hz.w * 0.7, hz.w * 1.8, hz.w * 1.4);
          ctx.restore();
        }
      }

      for (const up of level.updrafts) {
        if (up.x + up.w < left || up.x > right) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = U.rgba(th.glow, 0.14);
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 7; i++) {
          const t = U.wrap(time * 0.5 + i / 7, 1);
          const yy = up.y + up.h - t * up.h;
          const xx = up.x + 4 + ((i * 13) % Math.max(8, up.w - 12));
          const hh = 30 + (i % 3) * 12;
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.75;
          ctx.beginPath();
          ctx.moveTo(xx, yy);
          ctx.quadraticCurveTo(xx + 6, yy - hh * 0.5, xx + 2, yy - hh);
          ctx.stroke();
        }
        ctx.restore();
      }
    },

    drawForeProps(ctx, level, cam, time) {
      for (const p of level.props) {
        // Hand-painted SVG props replace the larger silhouettes.
        if (p.type === 'tree' && G.Sprites) {
          const s = p.s || 1;
          if (G.Sprites.draw(ctx, 'tree', p.x, p.y + 3, 176 * s, 194 * s)) continue;
        }
        if (p.type === 'lamp' && G.Sprites) {
          if (G.Sprites.draw(ctx, 'lantern', p.x, p.y + 4, 58, 96)) continue;
        }
        if (p.type === 'bench' && G.Sprites) {
          if (G.Sprites.draw(ctx, 'bench', p.x, p.y + 2, 82, 52)) continue;
        }
        if (p.type === 'well' && G.Sprites) {
          if (G.Sprites.draw(ctx, 'well', p.x, p.y + 3, 104, 104)) continue;
        }
        if (p.type === 'urn' && G.Sprites) {
          const bob = Math.sin(time * 1.6 + p.bob) * 1.2;
          if (G.Sprites.draw(ctx, 'urn', p.x, p.y + bob + 2, 34, 34)) continue;
        }
        if (p.type === 'house') {
          const x = p.x, y = p.y, w = p.w, h = p.h;
          const wallTop = y - h;
          ctx.save();
          const wg = ctx.createLinearGradient(0, wallTop, 0, y);
          wg.addColorStop(0, '#4a3630');
          wg.addColorStop(0.5, '#362622');
          wg.addColorStop(1, '#241816');
          ctx.fillStyle = wg;
          ctx.fillRect(x, wallTop, w, h);
          ctx.fillStyle = 'rgba(22,14,13,0.85)';
          ctx.fillRect(x, wallTop, 8, h);
          ctx.fillRect(x + w - 8, wallTop, 8, h);
          ctx.fillRect(x, wallTop + h * 0.52, w, 5);
          ctx.fillRect(x + w * 0.5 - 2, wallTop, 4, h * 0.52);
          const roofH = p.home ? 70 : 56;
          const rg = ctx.createLinearGradient(0, wallTop - roofH, 0, wallTop + 4);
          rg.addColorStop(0, '#2c2126');
          rg.addColorStop(1, '#181114');
          ctx.fillStyle = rg;
          ctx.beginPath();
          ctx.moveTo(x - 20, wallTop + 8);
          ctx.lineTo(x + w / 2, wallTop - roofH);
          ctx.lineTo(x + w + 20, wallTop + 8);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(0,0,0,0.35)';
          ctx.lineWidth = 1;
          for (let i = 1; i <= 3; i++) {
            const yy = wallTop + 8 - i * (roofH / 4);
            const inset = (i / 4) * (w / 2 + 20);
            ctx.beginPath();
            ctx.moveTo(x + w / 2 - inset, yy);
            ctx.lineTo(x + w / 2 + inset, yy);
            ctx.stroke();
          }
          ctx.strokeStyle = 'rgba(255,196,130,0.4)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x + w + 20, wallTop + 8);
          ctx.lineTo(x + w / 2, wallTop - roofH);
          ctx.stroke();
          ctx.fillStyle = 'rgba(30,22,22,0.95)';
          ctx.fillRect(x + w * 0.72, wallTop - roofH - 22, 15, 34);
          ctx.strokeStyle = 'rgba(220,220,230,0.10)';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(x + w * 0.72 + 7, wallTop - roofH - 24);
          ctx.quadraticCurveTo(x + w * 0.72 + 24 + Math.sin(time * 0.7 + p.phase) * 14, wallTop - roofH - 60, x + w * 0.72 + 6, wallTop - roofH - 104);
          ctx.stroke();
          const flick = 0.62 + Math.sin(time * 1.4 + p.phase) * 0.08;
          const winY = wallTop + 24;
          for (const wx of [x + 20, x + w - 54]) {
            if (wx + 34 > x + w - 12) continue;
            const wgl = ctx.createLinearGradient(wx, winY, wx, winY + 28);
            wgl.addColorStop(0, `rgba(255,214,150,${flick})`);
            wgl.addColorStop(1, `rgba(220,150,80,${flick * 0.7})`);
            ctx.fillStyle = wgl;
            ctx.fillRect(wx, winY, 32, 28);
            ctx.strokeStyle = 'rgba(18,12,12,0.95)';
            ctx.lineWidth = 3;
            ctx.strokeRect(wx, winY, 32, 28);
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(wx + 16, winY);
            ctx.lineTo(wx + 16, winY + 28);
            ctx.moveTo(wx, winY + 14);
            ctx.lineTo(wx + 32, winY + 14);
            ctx.stroke();
            const gl = ctx.createRadialGradient(wx + 16, winY + 14, 2, wx + 16, winY + 14, 50);
            gl.addColorStop(0, `rgba(255,190,110,${0.16 * flick})`);
            gl.addColorStop(1, 'rgba(255,190,110,0)');
            ctx.fillStyle = gl;
            ctx.fillRect(wx - 40, winY - 40, 112, 108);
          }
          const dx = x + w / 2 - 20, dy = y - (p.home ? 66 : 56);
          const dw = p.home ? 40 : 34, dh = y - dy;
          ctx.fillStyle = 'rgba(16,11,11,0.95)';
          ctx.fillRect(dx - 3, dy - 3, dw + 6, dh + 3);
          const dg = ctx.createLinearGradient(dx, dy, dx + dw, dy);
          dg.addColorStop(0, '#3a2a20');
          dg.addColorStop(1, '#22170f');
          ctx.fillStyle = dg;
          ctx.fillRect(dx, dy, dw, dh);
          ctx.strokeStyle = 'rgba(0,0,0,0.5)';
          ctx.lineWidth = 1.5;
          for (let i = 1; i < 3; i++) {
            ctx.beginPath();
            ctx.moveTo(dx + (dw / 3) * i, dy);
            ctx.lineTo(dx + (dw / 3) * i, dy + dh);
            ctx.stroke();
          }
          const spill = ctx.createLinearGradient(dx, y, dx + dw, y + 18);
          spill.addColorStop(0, 'rgba(255,200,130,0.22)');
          spill.addColorStop(1, 'rgba(255,200,130,0)');
          ctx.fillStyle = spill;
          ctx.beginPath();
          ctx.moveTo(dx, y);
          ctx.lineTo(dx + dw, y);
          ctx.lineTo(dx + dw + 26, y + 16);
          ctx.lineTo(dx - 26, y + 16);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(90,80,66,0.5)';
          ctx.fillRect(dx - 8, y - 4, dw + 16, 4);
          if (p.home) {
            const hg = ctx.createRadialGradient(x + w / 2, y - 90, 4, x + w / 2, y - 90, 150);
            hg.addColorStop(0, 'rgba(255,200,130,0.16)');
            hg.addColorStop(1, 'rgba(255,200,130,0)');
            ctx.fillStyle = hg;
            ctx.fillRect(x - 60, y - 250, w + 120, 260);
          }
          ctx.restore();
        } else if (p.type === 'tree') {
          const s = p.s || 1;
          ctx.save();
          ctx.fillStyle = '#1a1210';
          ctx.beginPath();
          ctx.moveTo(p.x - 9 * s, p.y);
          ctx.quadraticCurveTo(p.x - 4 * s, p.y - 60 * s, p.x - 6 * s, p.y - 118 * s);
          ctx.lineTo(p.x + 5 * s, p.y - 122 * s);
          ctx.quadraticCurveTo(p.x + 3 * s, p.y - 60 * s, p.x + 9 * s, p.y);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = '#1a1210';
          ctx.lineWidth = 4 * s;
          ctx.beginPath();
          ctx.moveTo(p.x - 2 * s, p.y - 100 * s);
          ctx.quadraticCurveTo(p.x - 30 * s, p.y - 132 * s, p.x - 44 * s, p.y - 150 * s);
          ctx.moveTo(p.x + 2 * s, p.y - 108 * s);
          ctx.quadraticCurveTo(p.x + 30 * s, p.y - 138 * s, p.x + 42 * s, p.y - 152 * s);
          ctx.stroke();
          const blobs = [[0, -160, 54], [-44, -134, 34], [42, -140, 38], [-16, -196, 34], [26, -190, 30]];
          for (const b of blobs) {
            ctx.fillStyle = '#14110f';
            ctx.beginPath();
            ctx.arc(p.x + b[0] * s, p.y + b[1] * s, b[2] * s, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 0.28;
          ctx.fillStyle = '#7a6642';
          for (const b of blobs) {
            ctx.beginPath();
            ctx.arc(p.x + b[0] * s + 3, p.y + b[1] * s - 3, b[2] * s * 0.95, Math.PI * 0.85, Math.PI * 2.15);
            ctx.fill();
          }
          ctx.restore();
        } else if (p.type === 'lamp') {
          ctx.save();
          ctx.fillStyle = 'rgba(14,11,10,0.95)';
          ctx.fillRect(p.x - 3, p.y - 104, 6, 104);
          ctx.fillRect(p.x - 14, p.y - 106, 28, 4);
          ctx.fillStyle = 'rgba(255,206,140,0.9)';
          ctx.fillRect(p.x - 7, p.y - 120, 14, 18);
          ctx.strokeStyle = 'rgba(20,16,12,0.95)';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x - 8, p.y - 121, 16, 20);
          ctx.fillStyle = 'rgba(20,16,12,0.95)';
          ctx.fillRect(p.x - 10, p.y - 124, 20, 3);
          const glow = 0.5 + Math.sin(time * 2.2 + p.phase) * 0.12;
          const g = ctx.createRadialGradient(p.x, p.y - 112, 2, p.x, p.y - 112, 90);
          g.addColorStop(0, `rgba(255,200,120,${0.30 * glow})`);
          g.addColorStop(0.4, `rgba(255,180,100,${0.10 * glow})`);
          g.addColorStop(1, 'rgba(255,180,100,0)');
          ctx.fillStyle = g;
          ctx.fillRect(p.x - 90, p.y - 202, 180, 200);
          ctx.restore();
        } else if (p.type === 'fence') {
          ctx.save();
          ctx.strokeStyle = 'rgba(52,38,30,0.95)';
          ctx.lineWidth = 3;
          for (let fx = p.x; fx <= p.x + p.w; fx += 30) {
            ctx.fillStyle = 'rgba(52,38,30,0.95)';
            ctx.fillRect(fx, p.y - 30, 3.5, 30);
          }
          ctx.beginPath();
          ctx.moveTo(p.x, p.y - 24);
          ctx.lineTo(p.x + p.w, p.y - 24);
          ctx.moveTo(p.x, p.y - 13);
          ctx.lineTo(p.x + p.w, p.y - 13);
          ctx.stroke();
          ctx.restore();
        } else if (p.type === 'bench') {
          ctx.save();
          ctx.fillStyle = 'rgba(46,32,24,0.95)';
          ctx.fillRect(p.x - 26, p.y - 20, 52, 5);
          ctx.fillRect(p.x - 26, p.y - 34, 52, 4);
          ctx.fillRect(p.x - 22, p.y - 20, 4, 20);
          ctx.fillRect(p.x + 18, p.y - 20, 4, 20);
          ctx.fillRect(p.x - 24, p.y - 34, 3, 16);
          ctx.fillRect(p.x + 21, p.y - 34, 3, 16);
          ctx.restore();
        } else if (p.type === 'tuft') {
          ctx.strokeStyle = 'rgba(72,92,58,0.55)';
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(p.x + i * 2.5, p.y);
            ctx.quadraticCurveTo(p.x + i * 2.5 + 3 * p.s, p.y - 8 * p.s, p.x + i * 2.5 + 6 * p.s, p.y - 14 * p.s);
            ctx.stroke();
          }
        } else if (p.type === 'bones') {
          ctx.save();
          ctx.translate(p.x, p.y);
          if (p.flip) ctx.scale(-1, 1);
          ctx.scale(p.s, p.s);
          ctx.fillStyle = 'rgba(210,200,180,0.32)';
          ctx.fillRect(-14, -4, 20, 3);
          ctx.fillRect(-2, -8, 3, 10);
          ctx.beginPath();
          ctx.arc(10, -6, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillRect(14, -3, 10, 2.4);
          ctx.restore();
        } else if (p.type === 'rubble') {
          ctx.fillStyle = 'rgba(0,0,0,0.4)';
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, p.s * 1.4, p.s * 0.5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(70,60,58,0.7)';
          ctx.beginPath();
          ctx.arc(p.x - p.s * 0.3, p.y - p.s * 0.3, p.s * 0.42, 0, Math.PI * 2);
          ctx.arc(p.x + p.s * 0.4, p.y - p.s * 0.2, p.s * 0.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'urn') {
          const bob = Math.sin(time * 1.6 + p.bob) * 1.2;
          ctx.save();
          ctx.translate(p.x, p.y + bob);
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 10, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(110,90,70,0.9)';
          ctx.beginPath();
          ctx.moveTo(-7, -2);
          ctx.quadraticCurveTo(-11, -18, 0, -20);
          ctx.quadraticCurveTo(11, -18, 7, -2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = 'rgba(160,140,110,0.5)';
          ctx.fillRect(-4, -20, 8, 3);
          ctx.restore();
        }
      }
    },
    drawMemories(ctx, level, cam, time) {
      const th = level.dungeon.theme;
      for (const m of level.memories) {
        if (m.taken) continue;
        if (m.x < cam.x - 120 || m.x > cam.x + 1080) continue;
        const bob = Math.sin(time * 1.25 + m.phase) * 7;
        const y = m.y + bob;
        const pulse = 0.65 + Math.sin(time * 2 + m.phase) * 0.18;
        // soft column of light
        const bg = ctx.createLinearGradient(0, y - 150, 0, y + 30);
        bg.addColorStop(0, U.rgba(th.accent, 0));
        bg.addColorStop(0.7, U.rgba(th.accent, 0.07 * pulse));
        bg.addColorStop(1, U.rgba(th.accent, 0));
        ctx.fillStyle = bg;
        ctx.fillRect(m.x - 20, y - 150, 40, 180);
        // halo
        const g = ctx.createRadialGradient(m.x, y, 2, m.x, y, 78);
        g.addColorStop(0, U.rgba('#ffffff', 0.30 * pulse));
        g.addColorStop(0.3, U.rgba(th.accent, 0.22 * pulse));
        g.addColorStop(1, U.rgba(th.accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, y, 78, 0, Math.PI * 2);
        ctx.fill();
        // feather
        if (!(G.Sprites && G.Sprites.draw(ctx, 'memory', m.x, y + 22, 34, 44, {
          composite: 'lighter'
        }))) {
          ctx.save();
          ctx.translate(m.x, y);
          ctx.rotate(Math.sin(time * 0.9 + m.phase) * 0.2 - 0.4);
          ctx.fillStyle = 'rgba(244,240,230,0.92)';
          ctx.beginPath();
          ctx.moveTo(0, -18);
          ctx.quadraticCurveTo(9, -2, 3, 16);
          ctx.quadraticCurveTo(-2, -1, 0, -18);
          ctx.fill();
          ctx.strokeStyle = U.rgba(th.accent, 0.7);
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, -17);
          ctx.lineTo(1.5, 15);
          ctx.stroke();
          ctx.restore();
        }
        // orbit motes
        for (let i = 0; i < 3; i++) {
          const a = time * (0.6 + i * 0.2) + m.phase + i * 2.1;
          const rr = 20 + i * 7;
          ctx.fillStyle = U.rgba(th.accent, 0.5 * pulse);
          ctx.beginPath();
          ctx.arc(m.x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.45, 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },

    drawTrainingMarks(ctx, level, cam, time) {
      if (!level.training || !level.trainingSteps || !level.trainingSteps.length) return;
      for (const step of level.trainingSteps) {
        if (step.done && step.id !== level.trainingFocus) continue;
        if (step.x < cam.x - 90 || step.x > cam.x + 1060) continue;
        const active = step.id === level.trainingFocus;
        const pulse = 0.5 + 0.5 * Math.sin(time * 2.6);
        const a = active ? 0.85 : 0.26;
        const y = GROUND_Y - 24;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = a * (0.55 + pulse * 0.45);
        const g = ctx.createRadialGradient(step.x, y, 2, step.x, y, active ? 54 : 34);
        g.addColorStop(0, 'rgba(255,233,176,0.28)');
        g.addColorStop(1, 'rgba(255,233,176,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(step.x, y, active ? 54 : 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(241,214,147,0.75)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(step.x, y, 12 + pulse * 1.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(step.x, y - 6);
        ctx.lineTo(step.x + 6, y);
        ctx.lineTo(step.x, y + 6);
        ctx.lineTo(step.x - 6, y);
        ctx.closePath();
        ctx.stroke();
        ctx.globalAlpha = a;
        ctx.font = '700 8.5px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#f3e6c8';
        ctx.fillText(step.key, step.x, y - 20);
        ctx.restore();
      }
    },

    drawShrines(ctx, level, cam, time) {
      const th = level.dungeon.theme;
      for (const s of level.shrines) {
        if (s.x < cam.x - 80 || s.x > cam.x + 1040) continue;
        const glow = s.active ? (0.55 + Math.sin(time * 2.4) * 0.12) : 0.10;
        const g = ctx.createRadialGradient(s.x, s.y - 46, 2, s.x, s.y - 46, s.active ? 84 : 40);
        g.addColorStop(0, U.rgba(th.accent, glow * 0.7));
        g.addColorStop(1, U.rgba(th.accent, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(s.x, s.y - 46, s.active ? 84 : 40, 0, Math.PI * 2);
        ctx.fill();
        if (G.Sprites && G.Sprites.draw(ctx, 'shrine', s.x, s.y + 3, 74, 82, {
          alpha: s.active ? 1 : 0.66
        })) {
          if (s.active) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = U.rgba(th.glow, 0.16 + Math.sin(time * 3) * 0.05);
            ctx.beginPath();
            ctx.arc(s.x, s.y - 48, 30, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          continue;
        }
        ctx.fillStyle = 'rgba(16,14,14,0.95)';
        ctx.fillRect(s.x - 15, s.y - 16, 30, 16);
        ctx.fillRect(s.x - 9, s.y - 34, 18, 20);
        ctx.fillRect(s.x - 20, s.y - 40, 40, 7);
        ctx.fillStyle = U.rgba(th.edge, 0.7);
        ctx.fillRect(s.x - 20, s.y - 40, 40, 2);
        if (s.active) {
          ctx.fillStyle = th.glow;
          ctx.beginPath();
          ctx.ellipse(s.x, s.y - 45, 3.4, 7 + Math.sin(time * 7) * 1.4, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,248,220,0.9)';
          ctx.beginPath();
          ctx.ellipse(s.x, s.y - 43, 1.6, 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },

    drawAltar(ctx, level, cam, time) {
      const a = level.altar;
      if (!a) return;
      if (a.x < cam.x - 120 || a.x > cam.x + 1080) return;
      const th = level.dungeon.theme;
      const pulse = 0.5 + Math.sin(time * 1.8) * 0.14;
      if (a.ready) {
        const g = ctx.createRadialGradient(a.x, a.y - 60, 4, a.x, a.y - 60, 130);
        g.addColorStop(0, U.rgba(th.glow, 0.35 * pulse));
        g.addColorStop(1, U.rgba(th.glow, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(a.x, a.y - 60, 130, 0, Math.PI * 2);
        ctx.fill();
        const bg = ctx.createLinearGradient(0, a.y - 300, 0, a.y - 40);
        bg.addColorStop(0, U.rgba(th.glow, 0));
        bg.addColorStop(1, U.rgba(th.glow, 0.16));
        ctx.fillStyle = bg;
        ctx.fillRect(a.x - 26, a.y - 300, 52, 260);
      }
      ctx.fillStyle = 'rgba(14,12,12,0.95)';
      ctx.fillRect(a.x - 34, a.y - 14, 68, 14);
      ctx.fillRect(a.x - 26, a.y - 40, 52, 26);
      ctx.fillRect(a.x - 40, a.y - 46, 80, 8);
      ctx.fillStyle = U.rgba(th.edge, 0.8);
      ctx.fillRect(a.x - 40, a.y - 46, 80, 2);
      ctx.fillStyle = 'rgba(60,50,45,0.95)';
      ctx.beginPath();
      ctx.ellipse(a.x, a.y - 50, 20, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = U.rgba(th.accent, a.ready ? 0.7 : 0.25);
      ctx.beginPath();
      ctx.ellipse(a.x, a.y - 51, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      if (G.Sprites) {
        G.Sprites.draw(ctx, 'altar', a.x, a.y + 4, 122, 116, {
          alpha: a.ready ? 1 : 0.82
        });
      }
      if (a.ready && a.relic && !a.taken) {
        const bob = Math.sin(time * 1.7) * 5;
        ctx.save();
        ctx.translate(a.x, a.y - 92 + bob);
        ctx.globalAlpha = 0.95;
        a.relic.icon(ctx, 62, time);
        ctx.restore();
      }
    },

    drawGate(ctx, level, cam, time) {
      const g = level.gate;
      if (!g) return;
      if (g.x < cam.x - 120 || g.x > cam.x + 1080) return;
      if (g.anim <= 0.01) return;
      const th = level.dungeon.theme;
      const topY = -20;
      const bottomY = topY + (g.h + 20) * g.anim;
      ctx.save();
      ctx.strokeStyle = 'rgba(20,18,20,0.95)';
      ctx.lineWidth = 7;
      for (let i = 0; i < 5; i++) {
        const bx = g.x + i * 5;
        ctx.beginPath();
        ctx.moveTo(bx, topY);
        ctx.lineTo(bx, bottomY);
        ctx.stroke();
      }
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(g.x - 4, bottomY);
      ctx.lineTo(g.x + 24, bottomY);
      ctx.stroke();
      ctx.fillStyle = U.rgba(th.accent, 0.25);
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.arc(g.x + i * 5, bottomY + 2, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },

    draw(ctx, level, cam, time) {
      this.drawWall(ctx, level, cam, time);
      this.drawTerrain(ctx, level, cam, time);
      this.drawHazards(ctx, level, cam, time);
      this.drawForeProps(ctx, level, cam, time);
      this.drawTrainingMarks(ctx, level, cam, time);
      this.drawMemories(ctx, level, cam, time);
      this.drawShrines(ctx, level, cam, time);
      this.drawAltar(ctx, level, cam, time);
      this.drawGate(ctx, level, cam, time);
    }
  };

  G.Level = Level;
})(window.G);

