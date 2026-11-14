/* Dungeon, boss, and story data. */
(function (G) {
  'use strict';

  const DUNGEONS = {
    throne: {
      id: 'throne',
      numeral: 'V',
      name: 'The Ashen Throne',
      epithet: 'the last room of the world',
      theme: {
        sky: ['#0d0a0d', '#2b1216'], far: '#241318', mid: '#301a1f', near: '#190f12',
        ground: '#241a1e', edge: '#4a333b', accent: '#e2703f', glow: '#ffb15c',
        fog: 'rgba(120,40,30,0.10)', particle: 'ember', light: '#ff9a4a'
      },
      track: 'throne',
      hazard: 'none',
      chambers: 1,
      width: 1500,
      dark: false,
      enemyTypes: [],
      boss: {
        key: 'sovereign',
        name: 'The Hollow Sovereign',
        epithet: 'last king of the ash age',
        hp: 460,
        color: '#c96a3f',
        aura: '#ff8a4a',
        scale: 1.95,
        phases: 3
      },
      intro: [
        { title: 'THE ASHEN THRONE', sub: 'the last room of the world' },
        { text: 'He is already waiting. He has been waiting since the first crow.' },
        { text: 'You have carried every relic you own up these stairs. That was the plan: spend everything, and be empty at the end.' },
        { text: 'The Sovereign laughs when he sees how old you are. He stops laughing when you do not slow down.' }
      ],
      outro: [
        { text: 'You drive the Blade through his shadow and into the stone. The seal takes.' },
        { text: 'The hall goes quiet enough to hear your own heart. It is not a young heart.' },
        { text: 'Forty years. And now — home.' }
      ],
      omen: 'The road turns down toward the Ember Foundry. The air already tastes of iron.'
    },

    foundry: {
      id: 'foundry',
      numeral: 'IV',
      name: 'The Ember Foundry',
      epithet: 'where the kingdom made its swords',
      theme: {
        sky: ['#170b07', '#3d150a'], far: '#2a120a', mid: '#3a1a0e', near: '#1d0d08',
        ground: '#2b1a13', edge: '#5d3422', accent: '#ff8a3d', glow: '#ffb15c',
        fog: 'rgba(200,80,20,0.10)', particle: 'ember', light: '#ff8a3d'
      },
      track: 'foundry',
      hazard: 'fire',
      chambers: 3,
      width: 2450,
      dark: false,
      enemyTypes: ['hound', 'archer', 'hound'],
      boss: {
        key: 'bellows',
        name: 'Bellows, the Cinder Warden',
        epithet: 'keeper of the forge that never cooled',
        hp: 300,
        color: '#d2602c',
        aura: '#ffb15c',
        scale: 1.6,
        phases: 2
      },
      intro: [
        { title: 'THE EMBER FOUNDRY', sub: 'where the kingdom made its swords' },
        { text: 'The bellows still breathe. Something down here learned to breathe with them.' },
        { text: 'Slag hisses under your boots. You have walked this floor before, when your knees were a younger man\'s problem.' }
      ],
      outro: [
        { text: 'The Warden folds into the coals and the coals go out, one by one, like a crowd leaving.' },
        { text: 'On the far wall: the ladder you climbed at nineteen, still bolted to the stone.' }
      ],
      omen: 'Below, water. The cistern has been patient, and it remembers how many you could not save.'
    },

    cistern: {
      id: 'cistern',
      numeral: 'III',
      name: 'The Sunken Cistern',
      epithet: 'the water the city drank and drowned in',
      theme: {
        sky: ['#05141a', '#0b2b36'], far: '#0d2530', mid: '#12363f', near: '#081c24',
        ground: '#153038', edge: '#2f5f6b', accent: '#68c6d8', glow: '#a8f0ff',
        fog: 'rgba(30,120,150,0.12)', particle: 'bubble', light: '#8fe6ff'
      },
      track: 'cistern',
      hazard: 'water',
      chambers: 3,
      width: 2450,
      dark: false,
      enemyTypes: ['wraith', 'archer', 'wraith'],
      boss: {
        key: 'choir',
        name: 'The Drowned Choir',
        epithet: 'every throat the flood took',
        hp: 310,
        color: '#3f8fa3',
        aura: '#8fe6ff',
        scale: 1.6,
        phases: 2
      },
      intro: [
        { title: 'THE SUNKEN CISTERN', sub: 'the water the city drank and drowned in' },
        { text: 'The water is up to the third landing. It is very still, the way a held breath is still.' },
        { text: 'Somewhere under it, the Choir is tuning.' }
      ],
      outro: [
        { text: 'The Choir goes under. The last note hangs in the dark like a lantern nobody carries.' },
        { text: 'You climb out on the western stair. Your hands are shaking, and not from cold.' }
      ],
      omen: 'West, then: the catacombs. They say the dead there count anyone who passes, and do not like the tally.'
    },
    catacombs: {
      id: 'catacombs',
      numeral: 'II',
      name: 'The Whispering Catacombs',
      epithet: 'every king\'s bones, and a few who were never kings',
      theme: {
        sky: ['#08070e', '#12101c'], far: '#141020', mid: '#1a1526', near: '#0b0912',
        ground: '#1d1826', edge: '#3a3350', accent: '#b9a6e0', glow: '#cbb6ff',
        fog: 'rgba(90,70,140,0.08)', particle: 'dust', light: '#b9a6e0'
      },
      track: 'catacombs',
      hazard: 'dark',
      chambers: 3,
      width: 2400,
      dark: true,
      enemyTypes: ['wraith', 'watcher', 'wraith'],
      boss: {
        key: 'mourner',
        name: 'The Pale Mourner',
        epithet: 'she who counts the dead',
        hp: 300,
        color: '#8a7aa8',
        aura: '#cbb6ff',
        scale: 1.6,
        phases: 2
      },
      intro: [
        { title: 'THE WHISPERING CATACOMBS', sub: 'every king\'s bones, and a few who were never kings' },
        { text: 'This is the dark you were warned about as a child. It has only gotten more patient.' },
        { text: 'Something in here is counting. You would rather not know the number.' }
      ],
      outro: [
        { text: 'The Mourner sets down her tally and lies beside the bones she kept.' },
        { text: 'You take the eastern stair. Behind you the whispering starts again, and it is somebody else\'s name.' }
      ],
      omen: 'Last is the wind. The cliffs will not be gentle with an old man and no wings.'
    },

    cliffs: {
      id: 'cliffs',
      numeral: 'I',
      name: 'The Windward Cliffs',
      epithet: 'the last wall before home',
      theme: {
        sky: ['#0e1728', '#4c4368'], far: '#222a44', mid: '#2b3350', near: '#121c2c',
        ground: '#282e40', edge: '#4f586f', accent: '#d8e6ff', glow: '#eaf2ff',
        fog: 'rgba(120,150,200,0.09)', particle: 'ash', light: '#d8e6ff'
      },
      track: 'cliffs',
      hazard: 'wind',
      chambers: 3,
      width: 2500,
      dark: false,
      enemyTypes: ['hound', 'archer', 'watcher'],
      boss: {
        key: 'gale',
        name: 'Gale, the Last Herald',
        epithet: 'the wind that would not let him pass',
        hp: 290,
        color: '#7d93b8',
        aura: '#d8e6ff',
        scale: 1.6,
        phases: 2
      },
      intro: [
        { title: 'THE WINDWARD CLIFFS', sub: 'the last wall before home' },
        { text: 'Below, the lights of the village. Small as spilled grain. Close enough to be cruel.' },
        { text: 'The Herald does not hate you. It is simply the last thing between you and a door that opens inward.' }
      ],
      outro: [
        { text: 'The Herald scatters, and the wind it was falls quiet, embarrassed.' },
        { text: 'The path down is narrow. You take it slowly. There is no reason left to hurry.' }
      ],
      omen: 'Beyond the cliffs: your village. Beyond that: nothing you have to do.'
    }
  };

  const VILLAGE = {
    id: 'village',
    numeral: 'HOME',
    name: "Crows' Rest",
    epithet: 'a village that kept a light on',
    theme: {
      sky: ['#2b2136', '#c98a63'], far: '#4a3550', mid: '#5e4354', near: '#2a1e26',
      ground: '#3a2c22', edge: '#6a5240', accent: '#ffd9a0', glow: '#ffd9a0',
      fog: 'rgba(255,200,140,0.07)', particle: 'ember', light: '#ffd9a0'
    },
    track: 'village'
  };
  const PROLOGUE = [
    { title: 'THE CROW\'S DREAM', sub: 'an elegy in five dungeons, walked backwards' },
    { text: 'The Sovereign is dead. It took you forty years to be able to say that sentence out loud.' },
    { text: 'You are old. The armor no longer fits the man who wore it into the first war — it fits what the war left of him.' },
    { text: 'Behind you the seal holds. Ahead of you: the road home, backwards through every dungeon you ever conquered.' },
    { text: 'You cannot carry all of it. At each threshold you will leave one thing behind — because your shoulders are done, or because it is time.' },
    { text: 'At the end there is a village, and a chair by a window, and someone who said she would wait.' }
  ];

  const PROLOGUE_NG = [
    { title: 'NEW GAME PLUS', sub: 'nine winters later' },
    { text: 'Nine winters after the old man came home, the seal cracked like river ice in spring.' },
    { text: 'You are the apprentice. You have his chipped sword, his bad habits, and a road you have only heard described after too much wine.' },
    { text: 'He left things behind, all the way to the throne. He always meant for someone to follow. He was not subtle about it.' },
    { text: 'Walk it the other way. Take back what he gave away. Do not stop until the Sovereign is ash twice over.' }
  ];

  const FINALE_FIRST = {
    title: 'THE ROAD HOME',
    lines: [
      'You come down the last switchback at dawn, and the village is exactly where you left it.',
      'The crow on the gatepost does not move as you pass. It has been dreaming of you.',
      'At the door you leave your boots, your belt, and the last two things you would not give a road.',
      'She is awake. Of course she is awake. She has been awake for forty years of nights.',
      '"You are late," she says, and makes room.',
      'You sit. The window is warm. Outside, the kingdom goes on being safe without you, which was the whole point.'
    ]
  };

  const FINALE_NG = {
    title: 'THE CROW\'S DREAM',
    lines: [
      'The Sovereign comes apart for the second time. It is not easier. It is only finished.',
      'You sit on the throne a while, because no one is left to tell you not to, and your legs are young and stupid and tired.',
      'The relics you gathered are warm against your back. Every one of them was a piece of him, left on purpose, like breadcrumbs for a bird.',
      'At the bottom of the stairs the crow is waiting. It looks at you the way it once looked at him.',
      'You go home the long way. There is a chair by a window, and a story that now has two tellers.',
      'The kingdom is safe. Again. For as long as that word is worth.'
    ]
  };

  G.Dungeons = {
    byId: DUNGEONS,
    order: ['throne', 'foundry', 'cistern', 'catacombs', 'cliffs'],
    reverse: ['cliffs', 'catacombs', 'cistern', 'foundry', 'throne'],
    village: VILLAGE,
    prologue: PROLOGUE,
    prologueNG: PROLOGUE_NG,
    finaleFirst: FINALE_FIRST,
    finaleNG: FINALE_NG,
    get(id) { return DUNGEONS[id]; },
    nextOf(id) {
      const i = this.order.indexOf(id);
      return i >= 0 && i + 1 < this.order.length ? this.order[i + 1] : null;
    },
    previousOf(id) {
      const i = this.order.indexOf(id);
      return i > 0 ? this.order[i - 1] : null;
    }
  };
})(window.G);
