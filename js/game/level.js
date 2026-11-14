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
      const chambers = isVillage ? 1 : dungeon.chambers;
      const width = isVillage ? 1800 : (chambers - 1) * CHAMBER_W + ARENA_W;
      const level = {
        id, dungeon, rng, width,
        height: LEVEL_H,
        isVillage,
        dark: !!dungeon.dark,
        hazard: dungeon.hazard || 'none',
        platforms: [], hazards: [], updrafts: [], decor: [], props: [],
        enemySpawns: [], shrines: [], chambers: [], gate: null,
        altar: null, bossSpawn: null,
        spawn: { x: 70, y: GROUND_Y - 60 },
        deathY: LEVEL_H + 120,
        bossArena: null,
        exit: null,
        time: 0
      };

      if (isVillage) { this._buildVillage(level, rng); return level; }

      const theme = dungeon.theme;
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

      level.props.push({ type: 'banner', x: 40, y: GROUND_Y - 210, w: 44, h: 170, color: theme.accent });
      level.props.push({ type: 'statue', x: 24, y: GROUND_Y - 96, h: 96 });
      if (level.altar) level.altar.x = width - 132;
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
      const left = cam.x - 60, right = cam.x + 1020;
      for (const p of level.platforms) {
        if (p.x > right || p.x + p.w < left) continue;
        if (p.kind === 'grass') {
          const g = ctx.createLinearGradient(0, p.y, 0, p.y + 160);
          g.addColorStop(0, '#5b4a35');
          g.addColorStop(0.12, '#41321f');
          g.addColorStop(1, '#1b140f');
          ctx.fillStyle = g;
          ctx.fillRect(p.x, p.y, p.w, 220);
          // worn path
          ctx.fillStyle = 'rgba(120,104,82,0.22)';
          ctx.fillRect(p.x, p.y, p.w, 9);
          ctx.fillStyle = 'rgba(30,24,18,0.25)';
          for (let px = p.x + 18; px < p.x + p.w - 10; px += 46) {
            ctx.beginPath();
            ctx.ellipse(px, p.y + 5 + Math.sin(px * 0.1) * 2, 12, 3, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = '#3d4f2e';
          ctx.fillRect(p.x, p.y - 4, p.w, 8);
          const gg = ctx.createLinearGradient(0, p.y - 8, 0, p.y + 2);
          gg.addColorStop(0, '#7d9155');
          gg.addColorStop(1, '#4a5c38');
          ctx.fillStyle = gg;
          ctx.fillRect(p.x, p.y - 6, p.w, 4);
          // soil strata
          ctx.strokeStyle = 'rgba(0,0,0,0.28)';
          ctx.lineWidth = 1.2;
          for (let sy = p.y + 22; sy < p.y + 200; sy += 21) {
            ctx.beginPath();
            for (let sx = p.x; sx <= p.x + p.w; sx += 40) {
              const yy = sy + Math.sin(sx * 0.01 + sy) * 2.5;
              if (sx === p.x) ctx.moveTo(sx, yy); else ctx.lineTo(sx, yy);
            }
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(170,150,120,0.16)';
          for (let px = p.x + 30; px < p.x + p.w; px += 97) {
            ctx.beginPath();
            ctx.ellipse(px, p.y + 52 + ((px * 7) % 96), 4, 2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = 'rgba(20,14,10,0.35)';
          for (let px = p.x + 70; px < p.x + p.w; px += 131) {
            ctx.beginPath();
            ctx.ellipse(px, p.y + 90 + ((px * 11) % 80), 7, 4, 0.2, 0, Math.PI * 2);
            ctx.fill();
          }
          // blades
          ctx.strokeStyle = 'rgba(112,134,78,0.55)';
          ctx.lineWidth = 1.3;
          for (let bx = p.x + 6; bx < Math.min(p.x + p.w, cam.x + 1050); bx += 17) {
            if (bx < cam.x - 20) continue;
            const hh = 5 + ((bx * 13) % 9);
            ctx.beginPath();
            ctx.moveTo(bx, p.y - 4);
            ctx.quadraticCurveTo(bx + 2, p.y - 4 - hh * 0.6, bx + 4, p.y - 4 - hh);
            ctx.stroke();
          }
          ctx.fillStyle = 'rgba(230,214,170,0.5)';
          for (let bx = p.x + 40; bx < Math.min(p.x + p.w, cam.x + 1000); bx += 137) {
            if (bx < cam.x - 10) continue;
            ctx.beginPath();
            ctx.arc(bx, p.y - 8, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
          continue;
        }
        if (p.kind === 'ledge') {
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(p.x + 3, p.y + p.h, p.w - 6, 8);
          const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
          g.addColorStop(0, U.mix(th.ground, th.edge, 0.35));
          g.addColorStop(1, U.mix(th.ground, '#000000', 0.45));
          ctx.fillStyle = g;
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = U.rgba(th.edge, 0.85);
          ctx.fillRect(p.x, p.y, p.w, 2.5);
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          for (let bx = p.x + 12; bx < p.x + p.w - 8; bx += 26) {
            ctx.fillRect(bx, p.y + 5, 1.5, p.h - 7);
          }
          continue;
        }
        const top = p.y;
        const bottom = Math.min(level.height + 40, p.y + p.h);
        const g = ctx.createLinearGradient(0, top, 0, bottom);
        g.addColorStop(0, U.mix(th.ground, th.edge, 0.28));
        g.addColorStop(0.18, th.ground);
        g.addColorStop(1, U.mix(th.ground, '#050406', 0.72));
        ctx.fillStyle = g;
        ctx.fillRect(p.x, top, p.w, bottom - top);
        ctx.fillStyle = U.rgba(th.edge, 0.9);
        ctx.fillRect(p.x, top, p.w, 3);
        ctx.fillStyle = U.rgba(th.accent, 0.16);
        ctx.fillRect(p.x, top + 3, p.w, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        for (let by = top + 26; by < bottom; by += 30) {
          ctx.fillRect(p.x, by, p.w, 1.6);
          const off = ((by / 30) | 0) % 2 === 0 ? 34 : 0;
          for (let bx = p.x + off; bx < p.x + p.w; bx += 68) {
            ctx.fillRect(bx, by, 1.6, 30);
          }
        }
        ctx.fillStyle = U.rgba(th.edge, 0.35);
        for (let bx = p.x + 14; bx < p.x + p.w - 6; bx += 41) {
          const hh = 6 + ((bx * 7) % 12);
          ctx.fillRect(bx, top + 3, 2, hh);
        }
      }
    },
    drawHazards(ctx, level, cam, time) {
      const left = cam.x - 80, right = cam.x + 1040;
      for (const hz of level.hazards) {
        if (hz.x > right || hz.x + hz.w < left) continue;
        const surface = hz.y + 6 + Math.sin(time * 2.2 + hz.phase) * 2.5;
        if (hz.kind === 'water') {
          const g = ctx.createLinearGradient(0, surface, 0, hz.y + hz.h);
          g.addColorStop(0, 'rgba(120,220,240,0.42)');
          g.addColorStop(0.35, 'rgba(40,120,150,0.5)');
          g.addColorStop(1, 'rgba(4,20,28,0.85)');
          ctx.fillStyle = g;
          ctx.fillRect(hz.x, surface, hz.w, hz.y + hz.h - surface);
          ctx.fillStyle = 'rgba(180,240,255,0.55)';
          ctx.fillRect(hz.x, surface, hz.w, 1.6);
          ctx.strokeStyle = 'rgba(160,230,250,0.25)';
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 3; i++) {
            ctx.beginPath();
            const yy = surface + 8 + i * 14;
            for (let x = hz.x; x <= hz.x + hz.w; x += 8) {
              const y2 = yy + Math.sin((x + time * 40 + i * 30) * 0.06) * 3;
              if (x === hz.x) ctx.moveTo(x, y2); else ctx.lineTo(x, y2);
            }
            ctx.stroke();
          }
        } else {
          const g = ctx.createLinearGradient(0, surface, 0, hz.y + hz.h);
          g.addColorStop(0, 'rgba(255,190,90,0.95)');
          g.addColorStop(0.25, 'rgba(220,90,30,0.95)');
          g.addColorStop(1, 'rgba(70,14,8,0.95)');
          ctx.fillStyle = g;
          ctx.fillRect(hz.x, surface, hz.w, hz.y + hz.h - surface);
          ctx.fillStyle = 'rgba(255,240,190,0.5)';
          for (let i = 0; i < 3; i++) {
            const bx = hz.x + ((time * 26 + i * 37 + hz.phase * 12) % hz.w);
            ctx.beginPath();
            ctx.arc(bx, surface + 6 + Math.sin(time * 3 + i) * 3, 2 + Math.sin(time * 5 + i) * 1.2, 0, Math.PI * 2);
            ctx.fill();
          }
          const g2 = ctx.createRadialGradient(hz.x + hz.w / 2, surface, 4, hz.x + hz.w / 2, surface, hz.w * 0.9);
          g2.addColorStop(0, 'rgba(255,120,40,0.20)');
          g2.addColorStop(1, 'rgba(255,120,40,0)');
          ctx.fillStyle = g2;
          ctx.fillRect(hz.x - hz.w * 0.3, surface - hz.w * 0.6, hz.w * 1.6, hz.w * 1.4);
        }
      }
      for (const up of level.updrafts) {
        if (up.x > right || up.x + up.w < left) continue;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(230,240,255,0.16)';
        ctx.lineWidth = 1.2;
        for (let i = 0; i < 7; i++) {
          const t = U.wrap(time * 0.55 + i / 7, 1);
          const yy = up.y + up.h - t * up.h;
          const xx = up.x + 4 + ((i * 13) % Math.max(8, up.w - 12));
          const hh = 30 + (i % 3) * 12;
          ctx.globalAlpha = Math.sin(t * Math.PI) * 0.8;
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
      this.drawShrines(ctx, level, cam, time);
      this.drawAltar(ctx, level, cam, time);
      this.drawGate(ctx, level, cam, time);
    }
  };

  G.Level = Level;
})(window.G);

