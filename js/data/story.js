/* Story: memory fragments, whispers, reflections, and epilogues. */
(function (G) {
  'use strict';

  const MEMORIES = {
    throne: {
      id: 'order',
      title: 'THE ORDER',
      lines: [
        'Before he was the Sovereign, he was King Oreth, and he was your friend.',
        'The order came in your hand, not his. Burn the grain city, and the war ends by winter.',
        'You carried the torch. He carried the name. The ash took you both — differently.'
      ],
      legacy: [
        'The journal\'s last page, in a hand that shakes: "He asked me to seal him. I told the kingdom I won."',
        'Wren reads it twice, then folds it into his coat, next to his own name.',
        'A king asked to be forgotten. A knight called it victory. The boy carries both.'
      ]
    },
    foundry: {
      id: 'plough',
      title: 'THE PLOUGH',
      lines: [
        'Your father forged this blade from a ploughshare and told you it would outlive you.',
        'You wanted to be a farmer. The kingdom wanted a sword. You were young, and the kingdom was loud.',
        'The first thing you killed was a man with your father\'s hands.'
      ],
      legacy: [
        '"The boy has my father\'s hands," the old man wrote. "I cannot teach him to swing without teaching him to bury."',
        'Wren looks at his own hands, broad and steady and already tired.',
        'He already knows how to bury. He is here to learn what else they are for.'
      ]
    },
    cistern: {
      id: 'mira',
      title: 'MIRA AT THE WATER',
      lines: [
        'Mira taught you to swim in this cistern, when the city was still a city and the water was only water.',
        'The night it flooded she pulled eleven children out, and went back for the twelfth.',
        'You were holding the gate. You were told to hold the gate. You held the gate.'
      ],
      legacy: [
        '"Mira pulled twelve out," he wrote. "I have told it as eleven for forty years, because the twelfth was mine to save."',
        'Wren wonders what a silence that size does to a man, and whether it has a shape.',
        'It does. It is shaped like a door he is walking toward.'
      ]
    },
    catacombs: {
      id: 'name',
      title: 'YOUR NAME',
      lines: [
        'The dead carve the names of everyone they count. You find yours on the wall, dated forty years ago.',
        'You have been walking as a ghost since the ash. The Sovereign was not the only thing you sealed that day.',
        'You did not want to come home. You wanted to be finished.'
      ],
      legacy: [
        '"If you are reading this, I did not come back. Do not carve my name. I was not one of the counted."',
        'Wren carves it anyway, small and deep, where the candlelight can find it.',
        'Someone should be counted. Someone should say it out loud.'
      ]
    },
    cliffs: {
      id: 'window',
      title: 'THE LIGHT IN THE WINDOW',
      lines: [
        'Below, a window. Mira never remarried. She keeps two chairs by it, and one of them is yours.',
        'All this way you told yourself you were returning a sword to its rack.',
        'But you are not going home to die, old man. You are going home to live — badly, and for whatever is left.'
      ],
      legacy: [
        '"The door opens inward," the journal says. "Everything worth carrying does."',
        'Wren thinks of two relics in his pack, and a chair by a window he has never seen.',
        'He does not know if the old man made it home. He is going to find out.'
      ]
    }
  };
  const WHISPERS = {
    throne: [
      { at: 0.16, text: 'The seal is cold beneath your hand. It has been waiting for you to leave.' },
      { at: 0.62, text: 'He is already standing. He has been standing for forty years.' }
    ],
    foundry: [
      { at: 0.18, text: 'The bellows breathe, slow as a sleeping animal.' },
      { at: 0.7, text: 'You made your first sword here. It is still on the wall, smaller than you remember.' }
    ],
    cistern: [
      { at: 0.2, text: 'The water holds the shape of every hand that ever reached into it.' },
      { at: 0.66, text: 'Do not look down. There is nothing down there you have not already carried.' }
    ],
    catacombs: [
      { at: 0.18, text: 'Do not answer when they call your name.' },
      { at: 0.6, text: 'They are not calling you. They are counting you.' }
    ],
    cliffs: [
      { at: 0.16, text: 'Below: one lit window. Above: nothing. Choose.' },
      { at: 0.62, text: 'The wind has been trying to turn you back for an hour. It is losing.' }
    ]
  };

  const BOSS_WHISPERS = {
    throne: 'He looks at your sword, then at your face, and says your name.',
    foundry: 'The Warden was a smith once. You remember his laugh.',
    cistern: 'The Choir sings the names of the drowned. Yours is not among them. It should be.',
    catacombs: 'The Mourner has been waiting for you to admit you belong here.',
    cliffs: 'The Herald is the last thing between you and a door that opens inward.'
  };

  const REFLECTIONS = [
    'One less thing to carry. The road thanks you. Something older does not.',
    'You are learning the difference between what you need and what you are afraid to put down.',
    'The pack is lighter. The silence is not.',
    'You have begun leaving things because you want to, not because you must.',
    'Two things left, and one of them is you.'
  ];

  const NG_RELIC_ECHOES = {
    blade: 'A note tied to the grip: "You will want to be the sword. Be the hand."',
    boots: 'A note pressed in the leather: "Cross the water. Do not stop to look at the bottom."',
    mantle: 'A note tucked in the collar: "Warmth is a loan. Pay it back."',
    lantern: 'A note wrapped round the bone handle: "The dark is not empty. Be kind to what is in it."',
    feather: 'A note in the quill: "One jump for the body. One for the fear."',
    shield: 'A note behind the boss: "An oath is a weight with a handle. Carry it or put it down, but choose."',
    vial: 'A note under the cork: "For the road. For the boy. For her."'
  };

  G.Story = {
    memories: MEMORIES,
    whispers: WHISPERS,
    bossWhispers: BOSS_WHISPERS,
    reflections: REFLECTIONS,
    ngEchoes: NG_RELIC_ECHOES,

    memoryFor(dungeonId, mode) {
      const m = MEMORIES[dungeonId];
      if (!m) return null;
      return {
        id: m.id,
        dungeon: dungeonId,
        title: m.title,
        lines: mode === 'legacy' ? m.legacy : m.lines
      };
    },

    chapterOf(dungeonId) {
      const d = G.Dungeons.get(dungeonId);
      return d && d.chapter ? d.chapter : '';
    },

    whispersFor(dungeonId) {
      return WHISPERS[dungeonId] || [];
    },

    bossWhisper(dungeonId) {
      return BOSS_WHISPERS[dungeonId] || 'The last door is a person. Open it anyway.';
    },

    reflection(leftCount) {
      return REFLECTIONS[Math.max(0, Math.min(REFLECTIONS.length - 1, leftCount - 1))];
    },

    relicEcho(itemId) {
      return NG_RELIC_ECHOES[itemId] || 'A note in the old man\'s hand: "Keep walking."';
    },

    /** Extra closing lines chosen by what was carried home and what was remembered. */
    epilogue(meta, run) {
      const out = [];
      const kept = (meta && meta.kept) || [];
      const has = (id) => kept.indexOf(id) >= 0;
      if (has('blade')) out.push('The blade goes above the door, and never comes down again.');
      if (has('lantern')) out.push('The lantern stays lit on the sill. Mira says the room has never been so warm.');
      if (has('vial')) out.push('The vial is empty by spring. He does not miss the light; it is in the room now.');
      if (has('feather')) out.push('The feather is given to a child who wants to be a crow when she grows up.');
      if (has('shield')) out.push('The shield is hung where the sun reaches it, so the oath can be read from the road.');
      if (has('mantle')) out.push('The mantle goes to the neighbour who is always cold. He wears it badly, and proudly.');
      if (has('boots')) out.push('The boots stay by the door. Guests borrow them. No one drowns.');
      if (run && run.memories && run.memories.length >= 5) {
        out.push('He tells her everything, in the order it happened, and does not stop when his voice goes.');
      }
      return out;
    },

    ngEpilogue(recovered) {
      if (recovered >= 5) {
        return [
          'Wren sets the seven relics on the throne steps and says the king\'s name out loud.',
          'The Sovereign does not rise. He bows — the way a tired man bows to a long shift ending.',
          'The ash goes quiet. Somewhere below, a crow leaves a branch it has not left in nine winters.',
          'The boy walks home the long way, with a full pack and an empty debt.',
          'There is a chair by a window. It opens inward.'
        ];
      }
      return [
        'Wren seals what is left of the Sovereign with three relics and a borrowed sword.',
        'It takes him all night. In the morning the hall is quiet, and he is older.',
        'He walks home with what he could carry, and a list of what he could not.',
        'The old man meets him at the gate. Neither of them says the thing they are both thinking.',
        'Some stories are handed on unfinished. This one has two tellers now.'
      ];
    }
  };
})(window.G);
