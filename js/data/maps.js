/* Hand-authored exploration maps. Coordinates use feet-level anchors. */
(function (G) {
  'use strict';
  function base(id) {
    const chapter = G.Chapters.get(id);
    return { id, chapter, width: chapter.width, height: chapter.height,
      spawn: { ...chapter.spawn }, platforms: [], ladders: [], hazards: [], movers: [],
      gates: [], checkpoints: [], things: [], npcs: [], enemies: [], triggers: [],
      decor: [], zones: [], projectiles: [], time: 0, chase: null, boss: null };
  }
  function floor(l, x, w, y) { l.platforms.push({ x, y, w, h: l.height - y + 180, kind: 'earth' }); }
  function plat(l, x, y, w, kind) { l.platforms.push({ x, y, w, h: 22, kind: kind || 'stone', oneWay: true }); }
  function ladder(l, x, top, bottom) { l.ladders.push({ x, y: top, w: 34, h: bottom - top }); }
  function hazard(l, x, y, w, h, type) { l.hazards.push({ x, y, w, h, type: type || 'water' }); }
  function mover(l, x, y, w, axis, range, speed, flag) { l.movers.push({ x, y, w, h: 20, axis, range, speed: speed || 1, phase: x * 0.01, flag, dx: 0, dy: 0, oneWay: true, kind: 'moving' }); }
  function gate(l, id, x, y, flag, any) { l.gates.push({ id, x, y: y - 220, w: 38, h: 220, flag, any }); }
  function check(l, id, x, y) { l.checkpoints.push({ id, x, y }); }
  function thing(l, type, id, x, y, extra) { l.things.push(Object.assign({ type, id, x, y }, extra || {})); }
  function npc(l, id, x, y, extra) { l.npcs.push(Object.assign({ id, x, y, facing: -1 }, extra || {})); }
  function enemy(l, type, x, y, min, max) { l.enemies.push({ type, x, y, min: min == null ? x - 160 : min, max: max == null ? x + 160 : max }); }
  function trigger(l, id, x, event, extra) { l.triggers.push(Object.assign({ id, x, w: 60, event }, extra || {})); }
  function decor(l, type, x, y, extra) { l.decor.push(Object.assign({ type, x, y }, extra || {})); }
  function zone(l, x, title, sub) { l.zones.push({ x, title, sub: sub || '' }); }
  function memory(l, id, x, y) { thing(l, 'memory', id, x, y); }
  function finish(l, exitY, exitAction) {
    const y = exitY == null ? l.spawn.y + 60 : exitY;
    check(l, 'arrival', l.spawn.x, l.spawn.y + 60);
    thing(l, 'exit', 'way-on', l.width - 125, y, { action: exitAction || 'nextChapter' });
    return l;
  }

  function hollow() {
    const l = base('hollow');
    floor(l, 0, 1500, 700); floor(l, 1600, 1700, 700); floor(l, 3450, 1550, 700); floor(l, 5200, 2700, 700);
    hazard(l, 1500, 770, 100, 150); hazard(l, 3300, 770, 150, 150); hazard(l, 5000, 770, 200, 150);
    plat(l, 1518, 735, 65, 'wood'); plat(l, 3340, 715, 70, 'wood'); mover(l, 5015, 690, 90, 'x', 80, 0.9);
    [[620,570,250],[980,470,180],[1260,570,170],[1740,565,240],[2020,455,180],[2440,555,220],
      [2770,440,190],[3630,560,210],[3910,450,180],[4250,545,240],[4630,430,170],[5350,555,220],
      [5680,450,180],[6050,550,220],[6500,430,220],[6900,535,180],[7350,450,200]].forEach(a => plat(l, a[0], a[1], a[2], 'wood'));
    ladder(l, 990, 470, 700); ladder(l, 2785, 440, 700); ladder(l, 4645, 430, 700); ladder(l, 6515, 430, 700);
    gate(l, 'orchard-gate', 2250, 700, 'orchardOpen');
    thing(l, 'lever', 'orchard-switch', 2090, 700, { action: 'orchardOpen', label: 'Open the orchard sluice' });
    npc(l, 'tamsin', 500, 700); npc(l, 'bram', 3020, 700, { trapped: true }); npc(l, 'mae', 7240, 700);
    thing(l, 'rescue', 'bram', 2940, 700, { action: 'bramRescue', label: 'Lift the transport brace' });
    thing(l, 'keepsake', 'blue-cup', 1090, 470, { label: 'A cup with two chipped swallows' });
    thing(l, 'keepsake', 'school-bell', 2850, 440, { label: 'The school bell, still warm from the sun' });
    memory(l, 'morning-before', 720, 570); memory(l, 'two-uniforms', 4710, 430); memory(l, 'mae-letter', 6570, 430);
    check(l, 'orchard', 1800, 700); check(l, 'old-school', 3600, 700); check(l, 'station', 6750, 700);
    enemy(l, 'drone', 4040, 565, 3820, 4450); enemy(l, 'crawler', 5500, 672, 5320, 5850); enemy(l, 'drone', 6250, 560, 6030, 6630);
    trigger(l, 'wake', 260, 'hollowOpening'); trigger(l, 'sirens', 3650, 'hollowSirens');
    trigger(l, 'road-choice', 3820, 'hollowRoad'); trigger(l, 'station-scene', 6960, 'hollowStation');
    [['house',260,700],['house',1250,700],['transport',3030,700],['school',2700,700],['orchard',1750,700],
      ['loudspeaker',3800,700],['grave',4550,700],['station',7240,700]].forEach(a => decor(l,a[0],a[1],a[2]));
    zone(l, 100, 'COURIER’S ROW', 'Lowhollow · population 83'); zone(l, 1650, 'THE OLD ORCHARD', 'upper road / drainage walk');
    zone(l, 3500, 'NO VICTORY WITHOUT SACRIFICE', 'a slogan, year 31'); zone(l, 6750, 'THE LAST PLATFORM', 'departures: one');
    return finish(l, 700);
  }

  function glasswood() {
    const l = base('glasswood');
    floor(l, 0, 1900, 760); floor(l, 2160, 1740, 760); floor(l, 4070, 1830, 760);
    floor(l, 5900, 1400, 760); floor(l, 7550, 950, 760);
    hazard(l, 1900, 820, 260, 180); hazard(l, 3900, 820, 170, 180); hazard(l, 7300, 820, 250, 180);
    mover(l, 3940, 745, 90, 'y', 65, 1.1);
    [[520,620,220],[830,510,180],[1160,620,180],[1510,535,200],[1910,635,100],[2050,600,100],
      [2300,610,230],[2600,500,190],[2900,400,220],[3240,490,190],[3520,380,230],[3790,500,170],
      [4200,610,230],[4500,500,210],[4830,390,230],[5220,510,190],[5560,600,170],
      [6100,590,240],[6450,480,210],[6790,370,210],[7140,500,180],[7350,610,100],[7480,560,100],
      [7730,590,220],[8050,470,180]].forEach(a => plat(l,a[0],a[1],a[2],a[1]<520?'glass':'wood'));
    ladder(l, 845, 510, 760); ladder(l, 2915, 400, 760); ladder(l, 4845, 390, 760); ladder(l, 6805, 370, 760);
    thing(l, 'bond', 'ink', 1510, 760, { action: 'inkBond', label: 'Unwind the wire from Ink’s wing' });
    npc(l, 'vei', 5200, 760); thing(l, 'choice', 'vei-choice', 5110, 760, { action: 'veiChoice', label: 'Speak with Sister Vei' });
    gate(l, 'greenhouse', 5650, 760, null, ['garden', 'signal']);
    memory(l, 'sera-ambulance', 900, 510); memory(l, 'roots-names', 3000, 400); memory(l, 'vei-garden', 4890, 390); memory(l, 'crow-nest', 6850, 370);
    thing(l, 'keepsake', 'glass-leaf', 3570, 380, { label: 'A leaf that rings instead of breaking' });
    check(l, 'ink-glade', 2270, 760); check(l, 'greenhouse', 4660, 760); check(l, 'far-wood', 7650, 760);
    enemy(l, 'drone', 2750, 625, 2480, 3200); enemy(l, 'turret', 3700, 716, 3690, 3710); enemy(l, 'crawler', 4350, 732, 4160, 4680); enemy(l, 'drone', 6350, 590, 6060, 6800);
    trigger(l, 'enter-wood', 300, 'glassOpening'); trigger(l, 'ink-cry', 1280, 'inkCry');
    trigger(l, 'canopy-route', 2830, 'routeCanopy', { y: 560, below: true }); trigger(l, 'trench-route', 2830, 'routeTrenches', { y: 650, above: true });
    trigger(l, 'vei-met', 4930, 'veiIntro'); trigger(l, 'last-trees', 7660, 'glassFarewell');
    for (let x=400;x<8200;x+=430) decor(l, x%860===400?'glassTree':'deadTree', x, 760, { seed:x });
    decor(l, 'greenhouse', 5200, 760); decor(l, 'ambulance', 1050, 760); decor(l, 'grave', 3350, 760);
    zone(l, 120, 'THE VERGE', 'the grass grows through boot prints'); zone(l, 2300, 'CANOPY / TRENCHES', 'both roads lead to Vei');
    zone(l, 4700, 'THE FIELD HOSPITAL', 'now a greenhouse'); zone(l, 7600, 'THE EASTERN ROOTS', 'Vesper line · 2 km');
    return finish(l, 760);
  }

  function drowned() {
    const l = base('drowned');
    floor(l, 0, 950, 720); floor(l, 1130, 1300, 720); floor(l, 2600, 1300, 720);
    floor(l, 4070, 530, 720); floor(l, 4760, 380, 670); floor(l, 5290, 360, 620);
    floor(l, 5790, 370, 670); floor(l, 6320, 580, 720); floor(l, 7100, 1900, 720);
    hazard(l, 950, 750, 180, 220); hazard(l, 2430, 750, 170, 220); hazard(l, 3900, 750, 170, 220);
    hazard(l, 4600, 700, 2500, 280, 'flood');
    plat(l, 980, 700, 110, 'train'); plat(l, 2460, 690, 100, 'train'); plat(l, 3930, 690, 110, 'train');
    [[460,580,240],[790,470,180],[1240,570,230],[1540,460,190],[1870,570,210],[2160,450,180],
      [2750,570,220],[3070,460,180],[3400,560,220],[3720,450,160],[4220,550,170],[4480,440,160],
      [4680,590,120],[4890,540,150],[5110,470,120],[5400,500,140],[5620,430,130],[5900,520,140],
      [6130,450,140],[6420,560,170],[6700,470,160],[6960,570,120],[7280,560,220],[7590,450,180],
      [7920,560,230],[8250,440,180],[8580,550,200]].forEach(a => plat(l,a[0],a[1],a[2],'train'));
    mover(l, 4640, 640, 110, 'y', 95, 1.2); mover(l, 5170, 590, 110, 'x', 95, 1.1);
    mover(l, 6180, 610, 120, 'y', 85, 1.35); mover(l, 6920, 650, 130, 'x', 70, 1.2, 'train');
    mover(l, 6990, 650, 130, 'x', 70, 1.2, 'dualRepair');
    ladder(l, 805, 470, 720); ladder(l, 1555, 460, 720); ladder(l, 3085, 460, 720); ladder(l, 7605, 450, 720); ladder(l, 8265, 440, 720);
    thing(l, 'ability', 'thread', 690, 720, { action: 'threadUnlock', label: 'Take the conductor’s spool' });
    npc(l, 'conductor', 3330, 720); thing(l, 'choice', 'conductor-choice', 3240, 720, { action: 'conductorChoice', label: 'Open the routing cabinet' });
    gate(l, 'routing-lock', 3820, 720, null, ['train', 'battery', 'dualRepair']);
    memory(l, 'last-passengers', 1610, 460); memory(l, 'bram-convoy', 3470, 560); memory(l, 'conductor-child', 6740, 470);
    thing(l, 'keepsake', 'paper-ticket', 2160, 450, { label: 'A return ticket, never punched' });
    check(l, 'terminal', 1260, 720); check(l, 'routing', 2760, 720); check(l, 'flood-start', 4180, 720); check(l, 'high-platform', 6420, 720); check(l, 'lift', 7350, 720);
    enemy(l, 'drone', 1950, 570, 1750, 2300); enemy(l, 'turret', 2950, 676, 2940, 2960); enemy(l, 'drone', 4460, 540, 4260, 4720);
    enemy(l, 'drone', 6520, 560, 6350, 6860); enemy(l, 'crawler', 7780, 692, 7500, 8120);
    trigger(l, 'terminal-opening', 280, 'drownedOpening'); trigger(l, 'conductor-speaks', 3030, 'conductorIntro');
    trigger(l, 'flood-warning', 4200, 'floodWarning'); trigger(l, 'flood-run', 4380, 'startFlood'); trigger(l, 'flood-clear', 6550, 'endFlood');
    trigger(l, 'lift-scene', 7350, 'drownedLift');
    for (let x=550;x<8700;x+=1100) decor(l, 'train', x, x>4600&&x<6300?670:720, { seed:x });
    decor(l, 'signal', 2890, 720); decor(l, 'ticketOffice', 1450, 720); decor(l, 'lift', 8240, 720);
    zone(l, 120, 'LOW PLATFORM', 'all return services suspended'); zone(l, 2750, 'ROUTING HOUSE', 'Conductor unit 6');
    zone(l, 4380, 'THE ARMISTICE TRAIN', 'mind the rising water'); zone(l, 7100, 'VESPER LIFT', 'surface clearance required');
    return finish(l, 720);
  }

  function vesper() {
    const l = base('vesper');
    floor(l, 0, 1700, 760); floor(l, 1800, 1900, 760); floor(l, 3880, 1500, 760);
    floor(l, 5520, 3680, 760);
    hazard(l, 1700, 820, 100, 200); hazard(l, 3700, 820, 180, 200); hazard(l, 5380, 820, 140, 200);
    plat(l, 1720, 730, 70, 'roof'); plat(l, 3740, 720, 100, 'roof'); plat(l, 5400, 730, 90, 'roof');
    [[430,620,240],[760,510,210],[1080,400,180],[1370,520,210],[1900,610,230],[2210,490,190],
      [2510,380,220],[2880,510,200],[3190,400,220],[3530,520,190],[3980,620,230],[4310,500,200],
      [4630,390,200],[4970,510,210],[5310,610,150],[5650,590,220],[5960,470,190],[6280,360,200],
      [6620,500,220],[6960,390,190],[7310,520,230],[7660,410,190],[8010,530,220],[8360,420,200],[8690,550,180]].forEach(a => plat(l,a[0],a[1],a[2],'roof'));
    ladder(l, 775, 510, 760); ladder(l, 1095, 400, 510); ladder(l, 2525, 380, 760); ladder(l, 4325, 500, 760); ladder(l, 6295, 360, 760); ladder(l, 8375, 420, 760);
    npc(l, 'nim', 1510, 760); thing(l, 'choice', 'nim-choice', 1430, 760, { action: 'nimChoice', label: 'Help Nim with the printing press' });
    gate(l, 'curfew-checkpoint', 2770, 760, 'nimChoiceMade');
    npc(l, 'cael', 6180, 760, { hidden: true });
    thing(l, 'memory-scene', 'siblings', 4700, 390, { action: 'siblingsMemory', label: 'Follow the red thread into the archive' });
    gate(l, 'keepers-door', 6650, 760, 'caelMet');
    memory(l, 'nim-names', 1130, 400); memory(l, 'victory-parade', 3260, 400); memory(l, 'cael-window', 6350, 360); memory(l, 'sera-keeper', 7730, 410);
    thing(l, 'keepsake', 'crow-puppet', 4690, 390, { label: 'A crow puppet with one button eye' });
    thing(l, 'keepsake', 'ration-card', 7020, 390, { label: 'Cael’s childhood ration card' });
    check(l, 'print-shop', 1840, 760); check(l, 'archive', 4030, 760); check(l, 'keep', 5700, 760); check(l, 'east-gate', 7350, 760);
    enemy(l, 'watcher', 2110, 570, 1910, 2460); enemy(l, 'drone', 3410, 580, 3100, 3660); enemy(l, 'watcher', 4240, 570, 4000, 4590);
    enemy(l, 'drone', 5640, 560, 5480, 5940); enemy(l, 'turret', 6900, 716, 6890, 6910); enemy(l, 'watcher', 8090, 570, 7860, 8430);
    trigger(l, 'city-opening', 270, 'vesperOpening'); trigger(l, 'nim-broadcast', 1260, 'nimIntro');
    trigger(l, 'curfew', 2950, 'curfewSweep'); trigger(l, 'keeper-reveal', 5890, 'caelReunion'); trigger(l, 'after-reunion', 6810, 'caelAfter');
    for (let x=250;x<9000;x+=650) decor(l, x%1300===250?'vesperHouse':'loudspeaker', x, 760, { seed:x });
    decor(l, 'printShop', 1510, 760); decor(l, 'archive', 4700, 760); decor(l, 'keep', 6200, 760);
    zone(l, 120, 'WESTERN INTAKE', 'present papers. avoid eye contact.'); zone(l, 2850, 'CURFEW DISTRICT', 'roofs / public archive / undercity');
    zone(l, 5700, 'THE KEEP', 'Keeper’s jurisdiction'); zone(l, 7200, 'THE OLD TRANSMITTER STAIR', 'authorised personnel only');
    return finish(l, 760);
  }

  function chorus() {
    const l = base('chorus');
    floor(l, 0, 1350, 800); floor(l, 1490, 1600, 800); floor(l, 3260, 1670, 800); floor(l, 5090, 4110, 800);
    hazard(l, 1350, 850, 140, 230, 'sparks'); hazard(l, 3090, 850, 170, 230, 'sparks'); hazard(l, 4930, 850, 160, 230, 'sparks');
    mover(l, 1370, 770, 100, 'x', 55, 1.1); mover(l, 3120, 770, 110, 'y', 80, 1.2); mover(l, 4960, 760, 110, 'x', 55, 1.4);
    [[470,650,230],[800,540,180],[1100,650,170],[1580,640,230],[1900,520,190],[2210,410,220],
      [2570,540,190],[2880,650,170],[3370,640,220],[3700,520,190],[4030,400,230],[4400,530,190],
      [4720,640,170],[5210,650,200],[5520,540,180],[5830,430,180],[6120,560,150],[6350,450,160],
      [6570,350,160],[6800,500,160],[7030,600,150],[7260,490,150],[7510,380,180],[7820,530,200],
      [8140,420,180],[8480,550,220],[8790,650,170]].forEach(a => plat(l,a[0],a[1],a[2],'machine'));
    ladder(l, 815, 540, 800); ladder(l, 2225, 410, 800); ladder(l, 4045, 400, 800); ladder(l, 5845, 430, 800);
    ladder(l, 6585, 350, 800); ladder(l, 7525, 380, 800); ladder(l, 8155, 420, 800);
    thing(l, 'memory-scene', 'sera-truth', 4150, 400, { action: 'seraTruth', label: 'Play Sera’s last maintenance recording' });
    gate(l, 'archive-lock', 4840, 800, 'seraTruth');
    [[6110,560,'coolant-a'],[6610,350,'coolant-b'],[7290,490,'coolant-c']].forEach(a => thing(l,'node',a[2],a[0],a[1],{ action:'bossNode', label:'Release the cooling valve' }));
    gate(l, 'custodian-lock', 7680, 800, 'custodianDown');
    memory(l, 'machine-lullaby', 2250, 410); memory(l, 'cael-order', 3740, 520); memory(l, 'sera-goodnight', 7550, 380);
    thing(l, 'keepsake', 'sera-thread', 4450, 530, { label: 'A spool of faded red thread' });
    check(l, 'assembly', 1600, 800); check(l, 'archive', 3400, 800); check(l, 'custodian', 5200, 800); check(l, 'transmitter-stair', 7900, 800);
    enemy(l, 'drone', 1760, 620, 1550, 2100); enemy(l, 'crawler', 2810, 772, 2600, 3050); enemy(l, 'turret', 3500, 756, 3490, 3510);
    enemy(l, 'drone', 4550, 590, 4350, 4810); enemy(l, 'watcher', 8100, 590, 7900, 8460);
    trigger(l, 'below', 280, 'chorusOpening'); trigger(l, 'nursery', 1970, 'machineNursery'); trigger(l, 'archive-voice', 3900, 'seraArchive');
    trigger(l, 'custodian-wake', 5360, 'startCustodian'); trigger(l, 'letter-theft', 7820, 'caelConfront');
    for (let x=500;x<9000;x+=720) decor(l, x%1440===500?'assembly':'machine', x, 800, { seed:x });
    decor(l, 'nursery', 2250, 800); decor(l, 'seraDesk', 4200, 800); decor(l, 'custodian', 6750, 800);
    zone(l, 120, 'SUBLEVEL 43', 'no human shift has clocked in for 6,204 days'); zone(l, 3350, 'SERA’S MAINTENANCE ARCHIVE', 'personal files unerased');
    zone(l, 5300, 'THE CUSTODIAN', 'force / three cooling valves'); zone(l, 7900, 'TRANSMITTER STAIR', 'surface access');
    return finish(l, 800);
  }

  function dawn() {
    const l = base('dawn');
    for (let i=0;i<10;i++) {
      const x=i*720, y=1110-i*90;
      floor(l, x, 650, y);
      if (i<9) hazard(l, x+650, y+60, 70, 200, 'storm');
      if (i%2===0 && i>0) check(l, 'ascent-'+i, x+65, y);
      if (i<9) plat(l, x+655, y-35, 65, 'bridge');
      if (i>0) decor(l, 'tower', x+330, y, { seed:i });
    }
    [[380,930,190],[910,810,160],[1210,690,180],[1730,690,160],[2040,570,170],[2500,590,160],
      [2810,470,170],[3240,500,160],[3550,380,170],[3980,420,170],[4300,300,180],[4740,340,160],
      [5050,220,170],[5480,260,160],[5790,150,170],[6220,180,170],[6540,110,150]].forEach(a => plat(l,a[0],a[1],a[2],'bridge'));
    ladder(l, 395, 810, 1020); ladder(l, 1225, 570, 840); ladder(l, 2055, 480, 750); ladder(l, 2825, 380, 660);
    ladder(l, 3565, 290, 570); ladder(l, 4315, 210, 480); ladder(l, 5065, 130, 390);
    mover(l, 1580, 790, 120, 'y', 120, 1.3, 'dualRepair'); mover(l, 3040, 580, 120, 'x', 120, 1.25, 'bramRescued');
    mover(l, 4480, 390, 120, 'y', 110, 1.35, 'train'); mover(l, 5860, 220, 120, 'x', 110, 1.4);
    memory(l, 'cael-promise', 2070, 570); memory(l, 'sera-lullaby', 5080, 220);
    thing(l, 'shelter', 'vei-shelter', 3600, 570, { flag: 'garden', label: 'Rest beneath Vei’s green canvas' });
    thing(l, 'finale', 'sera-letter', 6810, 300, { action: 'finale', label: 'Open Sera’s letter' });
    npc(l, 'bram', 3060, 660, { flag: 'bramRescued' }); npc(l, 'vei', 3630, 570, { flag: 'garden' });
    npc(l, 'conductor', 4480, 480, { any: ['train','dualRepair'] }); npc(l, 'nim', 5480, 390, { flag: 'nimHelp' });
    enemy(l, 'drone', 1850, 700, 1660, 2160); enemy(l, 'watcher', 3330, 520, 3120, 3650); enemy(l, 'drone', 4780, 330, 4550, 5100); enemy(l, 'watcher', 6120, 210, 5910, 6450);
    trigger(l, 'storm-opening', 260, 'dawnOpening'); trigger(l, 'bram-helps', 2900, 'bramReturns', { flag: 'bramRescued' });
    trigger(l, 'vei-helps', 3450, 'veiReturns', { flag: 'garden' }); trigger(l, 'conductor-helps', 4300, 'conductorReturns', { any: ['train','dualRepair'] });
    trigger(l, 'nim-helps', 5260, 'nimReturns', { flag: 'nimHelp' }); trigger(l, 'above-storm', 6100, 'aboveStorm');
    decor(l, 'dish', 6740, 300); decor(l, 'letterTree', 6360, 300);
    zone(l, 100, 'THE TRANSMITTER STAIR', 'wind warning · no shelter above'); zone(l, 2850, 'THE COUNTERWEIGHT', 'someone has tied a red rope');
    zone(l, 5000, 'ABOVE THE WEATHER', 'visibility: for the first time in years'); zone(l, 6400, 'EVERY STATION IS LISTENING', 'open the letter');
    thing(l, 'exit', 'way-on', 7050, 300, { action: 'finale', hidden: true });
    return l;
  }

  const builders = { hollow, glasswood, drowned, vesper, chorus, dawn };
  G.Maps = {
    build(id) {
      const level = builders[id]();
      level.platforms.forEach((p, i) => { p.id = 'p'+i; });
      level.movers.forEach(m => { m.baseX = m.x; m.baseY = m.y; });
      return level;
    }
  };
})(window.G);
