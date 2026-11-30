/* Chapter identity, palette, objectives, and persistent journey state. */
(function (G) {
  'use strict';
  const chapters = [
    {
      id: 'hollow', number: 'I', name: 'Lowhollow', title: 'The Houses That Watched',
      subtitle: 'The last train leaves at morning. Morning has almost gone.',
      objective: 'Reach the evacuation station beyond the old orchard.',
      width: 7900, height: 940, spawn: { x: 150, y: 640 }, track: 'hollow',
      theme: { paper: '#eee7dc', sky: ['#cbd6df', '#f2d7c5'], far: '#b6b6cb', mid: '#919caf', near: '#67788b', ground: '#7f8790', edge: '#d9c7ad', accent: '#e7ad82', glow: '#ffe7b5', ink: '#354553', weather: 'petals' }
    },
    {
      id: 'glasswood', number: 'II', name: 'The Glasswood', title: 'Where Roots Remember',
      subtitle: 'After the fire, the forest kept the shape of every flame.',
      objective: 'Follow Ink through the glass forest and find Sister Vei.',
      width: 8500, height: 1040, spawn: { x: 120, y: 700 }, track: 'glasswood',
      theme: { paper: '#e9e9df', sky: ['#c8e0d9', '#eed8dc'], far: '#b4cfc6', mid: '#8cb5ac', near: '#657f82', ground: '#718b83', edge: '#d4dfc5', accent: '#e6acb7', glow: '#f8efc7', ink: '#344e52', weather: 'seeds' }
    },
    {
      id: 'drowned', number: 'III', name: 'The Drowned Line', title: 'A Timetable for Nobody',
      subtitle: 'The trains are empty. They are never late.',
      objective: 'Cross the flooded terminal and reach the Vesper lift.',
      width: 9000, height: 980, spawn: { x: 120, y: 660 }, track: 'drowned',
      theme: { paper: '#e8e8e3', sky: ['#bfd8e5', '#f1cfc1'], far: '#a9c1d1', mid: '#7f9fb4', near: '#58788d', ground: '#6c8390', edge: '#e1b49f', accent: '#e7a58e', glow: '#fff0c9', ink: '#344b60', weather: 'rain' }
    },
    {
      id: 'vesper', number: 'IV', name: 'Vesper', title: 'The Perfect Quiet',
      subtitle: 'CURFEW IS KINDNESS. SILENCE IS SAFETY. THE WAR IS WON.',
      objective: 'Find the Keeper beyond the curfew checkpoints.',
      width: 9200, height: 1060, spawn: { x: 120, y: 700 }, track: 'vesper',
      theme: { paper: '#eee6df', sky: ['#d7c9d7', '#f0d6c9'], far: '#c5b6c3', mid: '#a392a7', near: '#736d83', ground: '#85818c', edge: '#ddc6b6', accent: '#d89ea9', glow: '#f8e4b5', ink: '#414151', weather: 'paper' }
    },
    {
      id: 'chorus', number: 'V', name: 'The Chorus', title: 'The War Beneath',
      subtitle: 'Below the city, tomorrow’s army is already being born.',
      objective: 'Stop the Custodian and reach Sera’s transmitter stair.',
      width: 9200, height: 1100, spawn: { x: 120, y: 740 }, track: 'chorus',
      theme: { paper: '#dedfeb', sky: ['#777b9d', '#c3b5ca'], far: '#777c99', mid: '#5e6684', near: '#424d69', ground: '#555d77', edge: '#c9b787', accent: '#c5add6', glow: '#f5dca5', ink: '#2e354d', weather: 'motes' }
    },
    {
      id: 'dawn', number: 'VI', name: 'The Last Transmitter', title: 'A Door Left Open',
      subtitle: 'Above the storm, every station is listening.',
      objective: 'Climb the transmitter. Open Sera’s letter at the top.',
      width: 7200, height: 1240, spawn: { x: 120, y: 1050 }, track: 'dawn',
      theme: { paper: '#f1e8dc', sky: ['#a9c9dc', '#f5cfb6'], far: '#b4c4d1', mid: '#8da5b5', near: '#647d8d', ground: '#738790', edge: '#e7c895', accent: '#edb18e', glow: '#fff2c5', ink: '#354b59', weather: 'storm' }
    }
  ];
  const byId = {};
  chapters.forEach((c, i) => { c.index = i; byId[c.id] = c; });

  function newRun() {
    return {
      version: 3, chapter: 'hollow', time: 0, deaths: 0,
      flags: Object.create(null), memories: [], keepsakes: [], visited: ['hollow'],
      people: { bram: 0, vei: 0, cael: 0, nim: 0 },
      abilities: { glide: false, thread: false },
      checkpoint: null, health: 4, maxHealth: 4,
      assist: false, reducedMotion: false, completed: false, ending: null
    };
  }

  G.Chapters = {
    order: chapters.map(c => c.id), all: chapters,
    get(id) { return byId[id] || chapters[0]; },
    next(id) { return chapters[Math.min(chapters.length - 1, this.order.indexOf(id) + 1)]; },
    newRun,
    helped(run) {
      return ['bramRescued', 'garden', 'train', 'dualRepair', 'nimHelp', 'custodianSpared']
        .filter(k => run.flags[k]).length;
    },
    sharedEnding(run) {
      return run.memories.length >= 10 && this.helped(run) >= 4 &&
        run.flags.caelTrust && run.flags.nimHelp && run.flags.seraTruth;
    }
  };
})(window.G);
