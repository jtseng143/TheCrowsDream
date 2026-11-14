/* Relics, their effects, and their vector icons. */
(function (G) {
  'use strict';

  const BLADE = {
    id: 'blade',
    name: 'Blade of the Drowned Star',
    kind: 'Weapon',
    tag: 'weapon',
    short: 'A star-forged tachi that has outlived three kingdoms.',
    effect: 'Heavy strikes. Longer reach.',
    stat: 'Strike 26 · 24 · 34',
    wound: 'Without it you swing a chipped iron sword. Every fight becomes a long and ugly thing.',
    leave: '"A blade carried too long forgets it was ever a plough."',
    leaveWhy: 'Its weight has begun to bend your shoulder. You plant it where the Sovereign fell.',
    find: 'It is still warm. It has been waiting, point-down in the ash.',
    color: '#cfe3ee',
    icon(ctx, s, t) {
      ctx.save();
      ctx.translate(s * 0.5, s * 0.5);
      ctx.rotate(-Math.PI / 4);
      const g = ctx.createLinearGradient(-s * 0.02, -s * 0.35, s * 0.02, s * 0.35);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.5, '#b9d6e6');
      g.addColorStop(1, '#6f8ea3');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.38);
      ctx.lineTo(s * 0.045, -s * 0.2);
      ctx.lineTo(s * 0.035, s * 0.2);
      ctx.lineTo(-s * 0.035, s * 0.2);
      ctx.lineTo(-s * 0.045, -s * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#c9a227';
      ctx.fillRect(-s * 0.11, s * 0.19, s * 0.22, s * 0.035);
      ctx.fillStyle = '#4a3a24';
      ctx.fillRect(-s * 0.02, s * 0.22, s * 0.04, s * 0.16);
      ctx.fillStyle = '#e8dfcd';
      ctx.beginPath();
      ctx.arc(0, -s * 0.4, s * 0.028 * (1 + Math.sin(t * 3) * 0.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const BOOTS = {
    id: 'boots',
    name: 'Tidewalker Boots',
    kind: 'Gear',
    tag: 'water',
    short: 'Boots of oiled seal-leather, stitched with drowned-men\'s hair.',
    effect: 'Cross deep water without drowning. Swim swiftly.',
    stat: 'Water: breathless · swift',
    wound: 'Without them, water drags at your legs and your lungs burn.',
    leave: '"I have crossed enough water for one life."',
    leaveWhy: 'Your ankles have swollen and will not take the straps. You set them at the cistern\'s lip.',
    find: 'They sit where the water is shallowest, laces tied, waiting.',
    color: '#6fb6c9',
    icon(ctx, s, t) {
      ctx.save();
      ctx.translate(s * 0.5, s * 0.5);
      ctx.fillStyle = '#2f4d55';
      for (const ox of [-0.15, 0.02]) {
        ctx.beginPath();
        ctx.moveTo(s * ox, -s * 0.06);
        ctx.lineTo(s * (ox + 0.13), -s * 0.06);
        ctx.lineTo(s * (ox + 0.13), s * 0.08);
        ctx.lineTo(s * (ox + 0.24), s * 0.12);
        ctx.lineTo(s * (ox + 0.24), s * 0.2);
        ctx.lineTo(s * ox, s * 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#3f6873';
        ctx.fillRect(s * ox, s * 0.02, s * 0.13, s * 0.03);
        ctx.fillStyle = '#2f4d55';
      }
      ctx.strokeStyle = 'rgba(150,220,240,' + (0.4 + Math.sin(t * 2.4) * 0.2) + ')';
      ctx.lineWidth = Math.max(1, s * 0.012);
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(s * (0.02 + i * 0.08), s * 0.1, s * 0.13, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
      ctx.restore();
    }
  };
  const MANTLE = {
    id: 'mantle',
    name: 'Cinder Mantle',
    kind: 'Gear',
    tag: 'fire',
    short: 'A cloak woven from the last fleece of a fire-ram.',
    effect: 'Walk unharmed through embers, slag and flame.',
    stat: 'Fire: immune · +4 armor',
    wound: 'Without it, every coal-field is a slow execution.',
    leave: '"Let the fire keep something of me."',
    leaveWhy: 'The wool has begun to smell of your burning. You leave it in the bellows\' mouth.',
    find: 'The mantle is folded on the anvil, untouched by cinders.',
    color: '#e0703a',
    icon(ctx, s, t) {
      ctx.save();
      ctx.translate(s * 0.5, s * 0.5);
      const g = ctx.createLinearGradient(0, -s * 0.3, 0, s * 0.3);
      g.addColorStop(0, '#b8452a');
      g.addColorStop(0.6, '#7d2b1c');
      g.addColorStop(1, '#3a1512');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-s * 0.16, -s * 0.26);
      ctx.quadraticCurveTo(0, -s * 0.12, s * 0.16, -s * 0.26);
      ctx.quadraticCurveTo(s * 0.3, s * 0.06, s * 0.22, s * 0.3);
      ctx.quadraticCurveTo(0, s * 0.2, -s * 0.22, s * 0.3);
      ctx.quadraticCurveTo(-s * 0.3, s * 0.06, -s * 0.16, -s * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,180,90,0.35)';
      ctx.lineWidth = Math.max(1, s * 0.01);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.18);
      ctx.lineTo(0, s * 0.24);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,' + Math.floor(120 + Math.sin(t * 4) * 40) + ',60,0.7)';
      ctx.beginPath();
      ctx.arc(s * 0.05, -s * 0.02, s * 0.022, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const LANTERN = {
    id: 'lantern',
    name: 'Soul Lantern',
    kind: 'Relic',
    tag: 'light',
    short: 'A paper lantern strung on a monk\'s finger-bone.',
    effect: 'Hold back the dark. Reveal hidden things.',
    stat: 'Light radius: far',
    wound: 'Without it the catacombs are a blind crawl, and the dead are not blind.',
    leave: '"I have seen enough of the dark. Let it have the lamp."',
    leaveWhy: 'Your hands shake too much to trim the wick. You hang it on the mourner\'s nail.',
    find: 'The lantern is lit. Nothing in this place should still be lit.',
    color: '#f0c46a',
    icon(ctx, s, t) {
      ctx.save();
      ctx.translate(s * 0.5, s * 0.5);
      ctx.strokeStyle = '#8a6f3a';
      ctx.lineWidth = Math.max(1, s * 0.012);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.34);
      ctx.lineTo(0, -s * 0.24);
      ctx.stroke();
      const pulse = 0.65 + Math.sin(t * 2.2) * 0.12;
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 0.26);
      g.addColorStop(0, 'rgba(255,236,180,' + pulse + ')');
      g.addColorStop(1, 'rgba(255,170,70,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, s * 0.02, s * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(240,196,106,0.95)';
      ctx.beginPath();
      ctx.moveTo(-s * 0.1, -s * 0.16);
      ctx.lineTo(s * 0.1, -s * 0.16);
      ctx.lineTo(s * 0.12, s * 0.16);
      ctx.lineTo(-s * 0.12, s * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7a1e1e';
      ctx.fillRect(-s * 0.12, -s * 0.18, s * 0.24, s * 0.035);
      ctx.fillRect(-s * 0.12, s * 0.155, s * 0.24, s * 0.03);
      ctx.restore();
    }
  };

  const FEATHER = {
    id: 'feather',
    name: 'Gravewind Feather',
    kind: 'Relic',
    tag: 'air',
    short: 'A crow\'s feather that is always falling, never landed.',
    effect: 'A second leap in mid-air.',
    stat: 'Double jump',
    wound: 'Without it, the high ledges of the cliffs are simply out of reach.',
    leave: '"I have spent my whole life climbing. Let the wind have it."',
    leaveWhy: 'Your knees no longer trust a second jump. You let it go over the edge.',
    find: 'The feather hangs in the air where he let it fall, still falling.',
    color: '#b8b1d8',
    icon(ctx, s, t) {
      ctx.save();
      ctx.translate(s * 0.5, s * 0.5 + Math.sin(t * 1.6) * s * 0.02);
      ctx.rotate(-0.5 + Math.sin(t) * 0.05);
      ctx.fillStyle = '#1c1a22';
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.36);
      ctx.quadraticCurveTo(s * 0.2, -s * 0.1, s * 0.06, s * 0.3);
      ctx.quadraticCurveTo(-s * 0.02, -s * 0.02, 0, -s * 0.36);
      ctx.fill();
      ctx.strokeStyle = '#7d7896';
      ctx.lineWidth = Math.max(1, s * 0.008);
      ctx.beginPath();
      ctx.moveTo(0, -s * 0.34);
      ctx.lineTo(s * 0.02, s * 0.36);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(184,177,216,0.5)';
      for (let i = 0; i < 5; i++) {
        const yy = -s * 0.24 + i * s * 0.09;
        ctx.beginPath();
        ctx.moveTo(s * 0.01, yy);
        ctx.lineTo(s * 0.13 - i * s * 0.008, yy + s * 0.06);
        ctx.stroke();
      }
      ctx.restore();
    }
  };
  const SHIELD = {
    id: 'shield',
    name: 'Oathkeeper\'s Shield',
    kind: 'Gear',
    tag: 'guard',
    short: 'A small round shield, its oath still legible beneath the dents.',
    effect: 'Guard against blows. Greatly reduces damage.',
    stat: 'Guard: 80% damage cut',
    wound: 'Without it, guarding is a scrap of habit that barely helps.',
    leave: '"An oath I cannot keep is only weight."',
    leaveWhy: 'You have kept every oath but one. The shield is too heavy for the last road.',
    find: 'The oath is still legible: HOLD THE LINE UNTIL I COME BACK.',
    color: '#d8d2c2',
    icon(ctx, s, t) {
      ctx.save();
      ctx.translate(s * 0.5, s * 0.5);
      const g = ctx.createRadialGradient(-s * 0.06, -s * 0.08, s * 0.02, 0, 0, s * 0.32);
      g.addColorStop(0, '#6c6a60');
      g.addColorStop(0.7, '#3f3d37');
      g.addColorStop(1, '#26241f');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#b79a4a';
      ctx.lineWidth = Math.max(1, s * 0.02);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(232,223,205,0.45)';
      ctx.lineWidth = Math.max(1, s * 0.008);
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#b79a4a';
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.04, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  };

  const VIAL = {
    id: 'vial',
    name: 'Vial of Last Light',
    kind: 'Relic',
    tag: 'heal',
    short: 'Three draughts of dawn, corked by a woman who knew he would need them.',
    effect: 'Drink to mend wounds. Three draughts per dungeon.',
    stat: '3 heals · 45 HP each',
    wound: 'Without it there is no mending between shrines.',
    leave: '"She filled this for me. I will not need the last of her light where I am going."',
    leaveWhy: 'You leave the vial at the threshold, as though returning a borrowed thing.',
    find: 'The glass is cold, but the light inside still moves when you shake it.',
    color: '#f7d9a8',
    icon(ctx, s, t) {
      ctx.save();
      ctx.translate(s * 0.5, s * 0.5);
      const glow = 0.45 + Math.sin(t * 2) * 0.1;
      const g = ctx.createRadialGradient(0, s * 0.06, 0, 0, s * 0.06, s * 0.3);
      g.addColorStop(0, 'rgba(255,238,196,' + glow + ')');
      g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, s * 0.06, s * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(180,200,190,0.35)';
      ctx.beginPath();
      ctx.moveTo(-s * 0.09, -s * 0.1);
      ctx.quadraticCurveTo(-s * 0.13, s * 0.1, -s * 0.07, s * 0.24);
      ctx.lineTo(s * 0.07, s * 0.24);
      ctx.quadraticCurveTo(s * 0.13, s * 0.1, s * 0.09, -s * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255,226,164,0.9)';
      ctx.beginPath();
      ctx.moveTo(-s * 0.085, s * 0.06);
      ctx.quadraticCurveTo(0, s * 0.16, s * 0.085, s * 0.06);
      ctx.lineTo(s * 0.065, s * 0.2);
      ctx.lineTo(-s * 0.065, s * 0.2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#6b5b3e';
      ctx.fillRect(-s * 0.05, -s * 0.18, s * 0.1, s * 0.09);
      ctx.restore();
    }
  };

  const ALL = [BLADE, BOOTS, MANTLE, LANTERN, FEATHER, SHIELD, VIAL];
  const BY_ID = {};
  ALL.forEach(it => { BY_ID[it.id] = it; });

  // Hand-painted SVG relic icons, with the original vector icons as fallback.
  ALL.forEach((it) => {
    const original = it.icon;
    it.icon = function (ctx, s, t) {
      if (G.Sprites && G.Sprites.draw(ctx, 'item-' + it.id, s * 0.5, s, s, s)) return;
      return original.call(this, ctx, s, t);
    };
  });

  G.Items = {
    ALL,
    BY_ID,
    get(id) { return BY_ID[id]; },
    /** Ordered by canonical relic order, filtered to the given ids. */
    ordered(ids) { return ALL.filter(it => ids.indexOf(it.id) >= 0); },
    allIds() { return ALL.map(it => it.id); }
  };
})(window.G);

