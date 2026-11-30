/* Concise character scenes and optional visual memories. */
(function (G) {
  'use strict';
  const L = (who, text, mood) => ({ who, text, mood: mood || 'neutral' });
  const M = (title, kind, captions) => ({ title, kind, frames: captions.map((caption, i) => ({ caption, beat: i })) });
  const memories = {
    'morning-before': M('Before the sirens', 'home', [
      'Tamsin always left a second cup on the sill. Ari always pretended not to notice.',
      'For eleven years, the war was a sound beyond the hills. Then the laundry began to shake.'
    ]),
    'two-uniforms': M('One grave, two coats', 'grave', [
      'The blue coat was folded beneath the grey one. Neither army would have allowed it.',
      'Someone had planted a flower where the two names met.'
    ]),
    'mae-letter': M('What Mae never posted', 'letter', [
      'A drawer of unsent letters. Every envelope addressed to a border that had moved.',
      'The oldest read: “Cael Vale. If alive. Lowhollow still waits.”'
    ]),
    'sera-ambulance': M('The wrong colour ambulance', 'ambulance', [
      'Sera had painted over the army cross with yellow birds.',
      'Inside, two soldiers slept against each other. Their uniforms faced the wall.'
    ]),
    'roots-names': M('Where roots remember', 'names', [
      'Vei tied a name to every sapling. The wind made the tags whisper.',
      'When she ran out of names, she kept planting.'
    ]),
    'vei-garden': M('A small, stubborn green', 'garden', [
      'The first tomato was crooked, underripe, and passed between eleven people.',
      'Nobody mentioned victory.'
    ]),
    'crow-nest': M('Things Ink chose', 'nest', [
      'Red thread. A postal seal. The silver paper from a ration bar.',
      'Underneath them all: a photograph of two children, face down.'
    ]),
    'last-passengers': M('The last passengers', 'train', [
      'Seventeen lunch tins beneath seventeen seats. No bodies were ever recovered.',
      'The Conductor still announced every stop so no one would miss home.'
    ]),
    'bram-convoy': M('Bram’s last order', 'convoy', [
      '“Advance until resistance is uniform.” Bram stopped the transport instead.',
      'He opened the doors. The people he had been sent to arrest carried him out.'
    ]),
    'conductor-child': M('A passenger named Finch', 'puppet', [
      'A child had taught the routing machine a song through the ticket window.',
      'It still played the tune before turning toward the front.'
    ]),
    'nim-names': M('Ink on every finger', 'printing', [
      'Nim cut the victory bulletin into narrow strips.',
      'On the back of every strip: a name the bulletin had omitted.'
    ]),
    'victory-parade': M('The same victory', 'parade', [
      'The photograph was nineteen years old. This year’s banner had the same date.',
      'Behind the painted crowd, a child searched the empty windows.'
    ]),
    'cael-window': M('The boy in the Keep', 'window', [
      'Cael watched children play beneath his curfew cameras.',
      'He turned one camera away. Just for four minutes. Then he reported himself.'
    ]),
    'sera-keeper': M('A mother’s bad arithmetic', 'keeper', [
      'Sera: one child in Lowhollow. One child in Vesper. One machine between them.',
      'She had called it a way to keep both safe.'
    ]),
    'machine-lullaby': M('The machine nursery', 'cradle', [
      'No soldiers. Only empty coats, rocked gently by assembly arms.',
      'The Chorus sang to them because Sera had forgotten to remove the lullaby.'
    ]),
    'cael-order': M('Cael’s first command', 'order', [
      'At fourteen, Cael ordered a room of adults to stop firing.',
      'They obeyed. He had been trying to make them stop ever since.'
    ]),
    'sera-goodnight': M('Not an apology', 'lullaby', [
      '“I cannot ask you to forgive me.” Sera’s recording shook. The machine kept perfect time.',
      '“So I am asking you to finish the song. Not my work. Yours.”'
    ]),
    'cael-promise': M('Under the kitchen door', 'door', [
      'During the bombing, Cael counted backwards. Ari counted forwards.',
      'They met at one hundred. Neither let go of the door.'
    ]),
    'sera-lullaby': M('Four notes, two children', 'family', [
      'Before engines, before commands: a kitchen, two cups, a hand on each small head.',
      'Sera sang the fourth note wrong. Both children always corrected her.'
    ])
  };
  const specials = {
    siblings: { title: 'One hundred', kind: 'door', playable: true, frames: [
      { caption: 'Move with A / D or ← / →. Reach Cael beneath the door.' },
      { caption: 'Young Cael held the door. Small Ari held the crow puppet.' },
      { caption: 'They promised that whoever opened the door first would wait for the other.' }
    ]},
    seraTruth: { title: 'Sera’s final maintenance recording', kind: 'sera', playable: true, frames: [
      { caption: 'Walk through the recording. The past cannot be changed, but it can be witnessed.' },
      { caption: 'Sera gave both armies the same stop signal. They gave the signal to their machines.' },
      { caption: 'Cael found her here. He carried her body home to Vesper and told the city she had escaped.' }
    ]}
  };

  const events = {
    hollowOpening: () => ({ lines: [
      L('TAMSIN', 'There you are. Mae said the train was leaving at nine, so naturally she started packing at dawn.', 'warm'),
      L('ARI', 'I was asleep at dawn. I thought that was what dawn was for.'),
      L('TAMSIN', 'Not today. Patrols crossed the river early.'),
      L('MAE · RADIO', 'Ari. One bag. One coat. No going back for anything that cannot wave goodbye.'),
      L('ARI', 'The crow on my roof can wave goodbye.'),
      L('MAE · RADIO', 'Then the crow has more sense than you. Station, before the siren.')
    ]}),
    hollowSirens: () => ({ lines: [
      L('LOUDSPEAKER', 'Citizens of Lowhollow. Your evacuation has been rescheduled for your convenience. It is happening now.'),
      L('ARI', 'That almost sounded like an apology.'),
      L('INK', 'Krr.', 'wary')
    ], set: { sirens: true } }),
    hollowRoad: run => ({ lines: run.flags.bramRescued ? [
      L('BRAM · RADIO', 'Drainage walk is clear. Upper road has a drone. Funny how I used to know their patrol songs by heart.'),
      L('ARI', 'Stay on this frequency, Bram. You can be my extremely guilty map.')
    ] : [
      L('LOUDSPEAKER', 'Upper road restricted. Lower drainage route unrestricted until further notice.'),
      L('INK', 'Caw.', 'wary'),
      L('ARI', 'Yes. I also trust the sign less than you do.')
    ] }),
    hollowStation: () => ({ lines: [
      L('MAE', 'One courier bag, one coat. You listened. I should record this for the harvest festival.', 'warm'),
      L('ARI', 'The train can wait one more minute.'),
      L('MAE', 'No, love. But we can take one anyway.'),
      L('ARI', 'You’re not coming, are you?', 'hurt'),
      L('MAE', 'Someone has to tell the soldiers the town is empty. I lie beautifully at my age.'),
      L('ARI', 'Mae—'),
      L('MAE', 'The letter on your bag. The crow brought it this morning. Sera’s hand, after all these years.', 'serious')
    ], choices: [
      { id: 'promise', label: '“I’ll come back.”', sub: 'Make the promise Mae wants to hear.', set: { promisedReturn: true }, lines: [
        L('ARI', 'Then don’t change the locks. I’m coming back.'),
        L('MAE', 'I will leave the smallest light on.', 'warm')
      ] },
      { id: 'honest', label: '“I don’t know when I’ll be back.”', sub: 'Offer the truth instead of a promise.', set: { honestGoodbye: true }, people: { mae: 1 }, lines: [
        L('ARI', 'I don’t know when I’ll be back. I don’t want our last words to be a lie.'),
        L('MAE', 'Good. Then let them be “I love you.” Those still travel.', 'warm')
      ] }
    ] }),
    glassOpening: () => ({ lines: [
      L('CONDUCTOR · OLD RECORDING', 'Next stop: Glasswood. Please do not touch the windows. The trees remember heat.'),
      L('ARI', 'Mum came this way. Mae’s letter said she was heading east.'),
      L('INK', 'Kraa?'),
      L('ARI', 'No, we are not reading it yet. If she wanted to be understood, she had twelve years to try.')
    ]}),
    inkCry: () => ({ lines: [
      L('INK', 'Kik—kik—', 'hurt'), L('ARI', 'Hey. Easy. That wire was made to hold a fence, not a bird.'),
      L('ARI', 'I’m going to need you to trust someone who has absolutely no references.')
    ], bark: true }),
    inkBond: () => ({ lines: [
      L('ARI', 'There. Try the left wing first. No heroic flapping.'), L('INK', 'Krr?', 'hope'),
      L('ARI', 'Fine. A little heroic flapping.'),
      L('TUTORIAL', 'Hold SPACE while falling to glide with Ink. Wind ribbons restore your glide.'),
      L('ARI', 'Still with me, then?'), L('INK', 'Caw.', 'warm')
    ], set: { inkBond: true } }),
    veiIntro: () => ({ lines: [
      L('SISTER VEI', 'Careful of the small green things. They have survived worse than your boots.'),
      L('ARI', 'Sister Vei? I’m looking for the eastern line. And perhaps a woman named Sera.'),
      L('SISTER VEI', 'You have her way of asking two questions when you are afraid of the second answer.'),
      L('ARI', 'Did you know her?', 'hurt'),
      L('SISTER VEI', 'I knew the person she was when nobody was watching. It was not the person either army photographed.')
    ]}),
    veiChoice: () => ({ lines: [
      L('SISTER VEI', 'One capacitor left. The pump can water every bed here. The radio can catch Sera’s old maintenance frequency.'),
      L('ARI', 'And I cannot repair one without taking the other.'),
      L('SISTER VEI', 'No. I will not pretend your choice is simple just because I know which one I want.')
    ], choices: [
      { id: 'garden', label: 'Give the garden water.', sub: 'Vei’s settlement will have shelter and food.', set: { garden: true }, people: { vei: 2 }, lines: [
        L('ARI', 'A recording can wait. People are thirsty now.'),
        L('SISTER VEI', 'Then take the green road. I will make sure someone is waiting when you need shelter.'),
        L('ARI', 'Mum would have chosen the radio.'),
        L('SISTER VEI', 'You are not required to become her mistake in order to understand it.')
      ] },
      { id: 'signal', label: 'Power Sera’s radio.', sub: 'Reveal her route and a hidden maintenance archive.', set: { signal: true }, people: { vei: -1 }, lines: [
        L('ARI', 'I need to know where she went. What she did.'),
        L('SISTER VEI', 'Then listen carefully. Knowing is not the same as carrying water.'),
        L('RADIO · SERA', '—if the Chorus reaches Vesper, Cael will think obedience is the same as peace—'),
        L('ARI', 'Cael? My brother is dead.'),
        L('SISTER VEI', 'No, little courier. He is only somewhere you have not looked.')
      ] }
    ] }),
    glassFarewell: run => ({ lines: run.flags.garden ? [
      L('SISTER VEI · RADIO', 'The east beds are already catching rain. You did that, whatever the radio tells you tomorrow.'),
      L('ARI', 'Tell the crooked tomato I said goodbye.')
    ] : [
      L('RADIO · SERA', 'Vesper maintenance stair. Keeper access: Cael Vale.'),
      L('ARI', 'He was fourteen. She left me and went looking for him. I have spent twelve years being angry at the wrong child.'),
      L('INK', 'Krr.', 'warm')
    ] }),
    bramRescue: () => ({ lines: [
      L('BRAM', 'Easy on the left brace. The engine is dead, but the suspension has a nasty sense of humour.'),
      L('ARI', 'You could have mentioned that before I crawled under it.'),
      L('BRAM', 'I was trying not to sound like a soldier giving orders. I am out of practice at everything else.'),
      L('ARI', 'Can you walk?'), L('BRAM', 'Yes. That is the part I still have to learn.'),
      L('ARI', 'There’s a drainage road east. Start with that.'),
      L('BRAM', 'I know machines. If you find one that needs apologising to, call this frequency.')
    ], set: { bramRescued: true }, people: { bram: 2 } }),
    drownedOpening: () => ({ lines: [
      L('CONDUCTOR', 'Good morning, passenger. The 07:10 to Vesper is six thousand, two hundred and four days late.'),
      L('ARI', 'That is a very specific apology.'),
      L('CONDUCTOR', 'I have had time to practise. Do you have a return ticket?'),
      L('ARI', 'Does anyone?')
    ]}),
    threadUnlock: () => ({ lines: [
      L('CONDUCTOR · CABINET', 'Emergency courier thread. For reaching trains that have forgotten how to stop.'),
      L('TUTORIAL', 'Press SHIFT or L to dash. Dash once on the ground or in the air; landing restores it.'),
      L('ARI', 'A tool for catching trains. Finally, a childhood dream with practical applications.'),
      L('INK', 'Caw!', 'warm')
    ], set: { thread: true } }),
    conductorIntro: () => ({ lines: [
      L('CONDUCTOR', 'Routing conflict. Civilian shelters require westbound service. Standing orders require eastbound service.'),
      L('ARI', 'Who gave the standing orders?'),
      L('CONDUCTOR', 'Ministry of Armistice. Department dissolved nineteen years ago. Awaiting further instruction.'),
      L('ARI', 'Then perhaps it is time someone stopped waiting.')
    ]}),
    conductorChoice: run => {
      const options = [
        { id: 'train', label: 'Free the westbound line.', sub: 'The Conductor will carry survivors, and return for you at Dawn.', set: { train: true }, lines: [
          L('ARI', 'New instruction: no more empty trains. Find people. Take them somewhere they choose.'),
          L('CONDUCTOR', 'Destination unknown. Route uncertain. This is… an acceptable inefficiency.'),
          L('ARI', 'Welcome to being a person. It’s mostly that.')
        ] },
        { id: 'battery', label: 'Take the lift battery.', sub: 'Power the direct route into Vesper; the trains remain under orders.', set: { battery: true }, lines: [
          L('ARI', 'I am sorry. Cael is in Vesper, and I cannot miss the only lift.'),
          L('CONDUCTOR', 'Passenger priority acknowledged. Please enjoy your journey.'),
          L('ARI', 'That was not a choice. That was arithmetic.'),
          L('INK', 'Krr.', 'wary')
        ] }
      ];
      if (run.flags.bramRescued) options.push({ id: 'dual', label: 'Let Bram attempt a dual repair.', sub: 'A harder repair: preserve the evacuation route and charge the lift.', set: { dualRepair: true, train: true, battery: true }, people: { bram: 1 }, lines: [
        L('BRAM · RADIO', 'Hold the copper lead. Yes, the sparking one. I can teach an old circuit a new trick.'),
        L('CONDUCTOR', 'Westbound civilian service restored. Vesper lift charged. Probability of success revised upward.'),
        L('ARI', 'Bram, you beautiful coward.'),
        L('BRAM · RADIO', 'I prefer “recovering strategist.”')
      ] });
      return { lines: [
        L('CONDUCTOR', 'One routing core. Two requests. Passenger may choose priority.'),
        L('ARI', 'There has to be a third answer.'),
        L('CONDUCTOR', 'There are one thousand, four hundred and six. Available tools support two.')
      ], choices: options };
    },
    floodWarning: () => ({ lines: [
      L('CONDUCTOR', 'Flood barrier failure. Passengers are advised to proceed with unreasonable haste.'),
      L('ARI', 'Ink. High road. Now.'), L('INK', 'CAW!', 'wary')
    ], bark: true }),
    startFlood: () => ({ lines: [L('CONDUCTOR', 'Next stop: above the water.')] , bark: true }),
    endFlood: () => ({ lines: [L('ARI', 'We made it. You can stop heroic flapping now.'), L('INK', 'krr…', 'hurt')], bark: true }),
    drownedLift: run => ({ lines: run.flags.dualRepair ? [
      L('BRAM · RADIO', 'Lift has power. First westbound train has people in it. Actual people, Ari.'),
      L('CONDUCTOR', 'Passenger Bram has revised my definition of a good morning.'),
      L('ARI', 'Mine too.')
    ] : run.flags.train ? [
      L('CONDUCTOR', 'Westbound evacuation underway. Vesper lift will use reserve power. Please expect stairs.'),
      L('ARI', 'Stairs I can manage. It’s leaving people behind I’m bad at.')
    ] : [
      L('CONDUCTOR', 'Vesper lift fully charged. Eastbound military service will resume after your departure.'),
      L('ARI', 'Then this is the part where I keep walking before I change my mind.'),
      L('INK', 'Krr.', 'wary')
    ] }),
    vesperOpening: () => ({ lines: [
      L('PUBLIC ADDRESS', 'Welcome to Vesper. There is no war here. There has never been a war here. Report memories of war to your nearest Keeper.'),
      L('ARI', 'Clean streets. Clean walls. Everyone walking like their shoes are listening.'),
      L('INK', 'Krr…', 'wary'),
      L('ARI', 'Stay close. And please do not steal anything official.')
    ]}),
    nimIntro: () => ({ lines: [
      L('NIM', 'If you are here for a travel permit, I am out. If you are here for the truth, I am also out. Almost.'),
      L('ARI', 'I’m looking for the Keep.'),
      L('NIM', 'Everyone is looking for the Keep until the Keep starts looking for them.'),
      L('ARI', 'What are you printing?'),
      L('NIM', 'Names. The bulletin uses so much ink saying “victory” there is none left for people.')
    ]}),
    nimChoice: () => ({ lines: [
      L('NIM', 'The roof carriers can get these past curfew. I need one more pair of hands and someone who looks sufficiently uninteresting.'),
      L('ARI', 'I have spent my whole life training for the second part.'),
      L('NIM', 'The Keeper will notice. He notices everything. That is not a reason for me to stop, but it might be one for you.')
    ], choices: [
      { id: 'help', label: 'Carry the names across the roofs.', sub: 'Nim’s testimony will reach the transmitter.', set: { nimChoiceMade: true, nimHelp: true }, people: { nim: 2 }, lines: [
        L('ARI', 'Give me the west bundle. Ink can take the narrow gutter.'),
        L('NIM', 'Your crow has a postal band. Your crow is overqualified.'),
        L('NIM', 'When the city starts listening, I will make sure it hears you back.')
      ] },
      { id: 'refuse', label: 'Ask for safe passage instead.', sub: 'Leave Nim’s mission untouched and take the public checkpoint.', set: { nimChoiceMade: true, nimRefused: true }, people: { nim: -1 }, lines: [
        L('ARI', 'I have a brother behind that gate. I cannot lose him again for a bag of paper.'),
        L('NIM', 'It is never just paper. But it is your bag. Your choice.'),
        L('NIM', 'The public gate is east. Tell them you saw nothing. It is the city’s favourite language.')
      ] }
    ] }),
    curfewSweep: () => ({ lines: [
      L('PUBLIC ADDRESS', 'Curfew is kindness. A watcher drone is a friend you have not met.'),
      L('NIM · WHISPER', 'Roofs or undercity. The street checkpoint reads your face.'),
      L('ARI', 'What does it do when it recognises someone?'),
      L('NIM · WHISPER', 'Forgets they were here.')
    ], bark: true }),
    caelReunion: () => ({ lines: [
      L('KEEPER', 'Ari. You still tap twice before you open a door.', 'warm'),
      L('ARI', 'Take off the mask.'),
      L('KEEPER', 'You used to hate it when I did that in the dark.'),
      L('ARI', 'Cael?', 'hurt'),
      L('CAEL', 'You grew. I always thought that would be the easiest thing to imagine.'),
      L('ARI', 'I buried an empty coat for you.'),
      L('CAEL', 'I know. I read the letter Mae never sent.'),
      L('ARI', 'You knew we were alive and you stayed here?', 'hurt'),
      L('CAEL', 'I kept this city alive. Then one year became twelve. Come inside. Please.'),
      L('ARI', 'Mum’s letter led me here. What is the Chorus?')
    ], choices: [
      { id: 'trust', label: 'Take Cael’s hand.', sub: 'Listen before challenging the peace he built.', set: { caelMet: true, caelTrust: true }, people: { cael: 2 }, lines: [
        L('ARI', 'One hundred and one. I opened the door first.'),
        L('CAEL', 'I waited.', 'warm'),
        L('ARI', 'Then wait a little longer. Show me everything. Not the version above ground.'),
        L('CAEL', 'Everything. And when you see it, you will understand why I cannot just switch it off.')
      ] },
      { id: 'challenge', label: 'Ask who the peace is for.', sub: 'Keep your distance and demand the truth.', set: { caelMet: true, caelChallenged: true }, people: { cael: -1 }, lines: [
        L('ARI', 'You count cameras and call it safety. Mum counted machines and called it family.'),
        L('CAEL', 'You have been in my city for one hour.'),
        L('ARI', 'And I have been without my brother for twelve years. I have questions for both of you.'),
        L('CAEL', 'Then ask them below. Where neither of us can lie cleanly.')
      ] }
    ] }),
    caelAfter: run => ({ lines: run.flags.caelTrust ? [
      L('CAEL', 'The red thread in your satchel. You kept it.'),
      L('ARI', 'I kept everything. It was a terrible strategy.'),
      L('CAEL', 'I kept your crow puppet. Also terrible.', 'warm')
    ] : [
      L('CAEL', 'The transmitter stair is through the old archive. Do not make me escort you like a prisoner.'),
      L('ARI', 'Then stop making doors that only open from your side.')
    ] }),
    chorusOpening: () => ({ lines: [
      L('CAEL', 'The first ceasefire lasted eleven minutes. The second lasted a day. The Chorus has kept the third alive for six years.'),
      L('ARI', 'By pointing weapons at everyone?'),
      L('CAEL', 'By making the cost of breaking it immediate. People are very imaginative about peace when fear leaves no room for hope.'),
      L('ARI', 'That sounds like something you needed to believe at fourteen.')
    ]}),
    machineNursery: () => ({ lines: [
      L('ARI', 'There is no one inside those coats.'),
      L('CAEL', 'There does not need to be. That is why no more parents get a folded flag.'),
      L('INK', 'Krr…', 'hurt'),
      L('ARI', 'And no more children get to choose anything else.')
    ], bark: true }),
    seraArchive: () => ({ lines: [
      L('SERA · RECORDING', 'Maintenance log. The Chorus has begun interpreting grief as a command input.'),
      L('CAEL', 'She thought she could teach it mercy by showing it our childhood.'),
      L('ARI', 'You let me think she abandoned me for a machine.'),
      L('CAEL', 'She abandoned me for the same machine. I was trying to make it useful.')
    ]}),
    startCustodian: () => ({ lines: [
      L('CUSTODIAN', 'Keeper authority conflict. Protect the Chorus. Detain Sera Vale’s remaining instruction.'),
      L('CAEL · RADIO', 'Its cooling valves can shut it down without waking the army. Or reflect its pulses. Either way, Ari—move.'),
      L('ARI', 'Three valves. One extremely unhappy appliance. Understood.')
    ], bark: true }),
    caelConfront: run => ({ lines: run.flags.custodianSpared ? [
      L('CAEL', 'You stopped it without breaking the core. Sera would have called that elegant.'),
      L('ARI', 'You would have called it slow.'),
      L('CAEL', 'Both can be true.')
    ] : [
      L('CAEL', 'The whole sublevel felt that.'),
      L('ARI', 'It was trying to keep me here. I needed it to stop.'),
      L('CAEL', 'That is what I tell myself every curfew.')
    ], follow: [
      L('CAEL', 'Give me the letter. Whatever she encoded could silence every defence above Vesper.'),
      L('ARI', 'So you did know what was in it.'),
      L('CAEL', 'I knew her. That was worse.'),
      L('ARI', 'I carried it through three armies. You do not get to open it for me.'),
      L('CAEL', 'And you do not get to gamble a city because you are angry.'),
      L('INK', 'KRA!', 'wary'),
      L('ARI', 'Ink!'),
      L('CAEL', 'Your bird just stole a military cipher.'),
      L('ARI', 'My bird has excellent judgement. See you at the top, Cael.')
    ] }),
    dawnOpening: () => ({ lines: [
      L('PUBLIC ADDRESS', 'Emergency protocol. Keeper authority suspended. Transmitter access denied.'),
      L('ARI', 'For once, the whole world agrees with me: this was a terrible idea.'),
      L('INK', 'Caw!', 'warm'),
      L('ARI', 'Yes. We are doing it anyway.')
    ]}),
    bramReturns: () => ({ lines: [
      L('BRAM', 'Courier! Red rope is safe. Grey rope is decorative military optimism.'),
      L('ARI', 'You came.'),
      L('BRAM', 'You started with walking. I thought I would try the next impossible thing.')
    ], bark: true }),
    veiReturns: () => ({ lines: [
      L('SISTER VEI', 'Under the green canvas, little courier. Breathe. Even the sky has to stop sometimes.'),
      L('ARI', 'The garden?'),
      L('SISTER VEI', 'Fed and sheltered. You are not the only person who can keep a promise.')
    ], bark: true }),
    conductorReturns: () => ({ lines: [
      L('CONDUCTOR', 'Unscheduled passenger pickup. Please disregard the absence of rails.'),
      L('ARI', 'You learned how to fly?'),
      L('CONDUCTOR', 'No. Bram revised the definition of a track.')
    ], bark: true }),
    nimReturns: () => ({ lines: [
      L('NIM · BROADCAST', 'Vesper, this is Nim. Before the order, a name: Elian Rill. Before the next, a name: Sera Vale.'),
      L('ARI', 'You are on every speaker.'),
      L('NIM · BROADCAST', 'I know. I finally found a use for their cameras.')
    ], bark: true }),
    aboveStorm: () => ({ lines: [
      L('CAEL · RADIO', 'Ari. The city is below you. Please look at it before you decide what peace costs.'),
      L('ARI', 'I am looking. For the first time, nobody is telling me what I see.')
    ], bark: true }),
    orchardOpen: () => ({ lines: [L('ARI', 'Water away, gate open. Grandma’s rule of engineering: try the handle before making a speech.')], bark: true })
  };

  function finale(run) {
    const shared = G.Chapters.sharedEnding(run);
    return { lines: [
      L('SERA · LETTER', 'Ari. If this letter reached you, someone carried a small thing farther than I could carry a big one.'),
      L('SERA · LETTER', 'I built the Chorus from the four notes I sang when you and Cael were frightened. I thought fear was the thing to remove.'),
      L('SERA · LETTER', 'It is not. Fear is how we know to hold one another. Obedience is what happens when no one is allowed to let go.'),
      L('SERA · LETTER', 'The shutdown is the fourth note. Not our wrong one. Yours. Sing it the way you remember.'),
      L('ARI', 'I spent twelve years not opening this because I wanted her to come back and explain it herself.', 'hurt'),
      L('CAEL', 'So did I.'), L('ARI', 'You climbed after me.'),
      L('CAEL', 'You opened the door first. I said I would wait.'), L('INK', 'Krr.', 'warm')
    ], choices: [
      { id: 'free', label: 'Let every machine rest.', sub: 'Release local control. End the enforced peace and trust an uncertain morning.', lines: [
        L('ARI', 'No more orders from a room no one can refuse.'),
        L('CAEL', 'Some of them will choose to fight.'),
        L('ARI', 'Yes. And some will finally get to choose not to. We stay. We help with both.')
      ] },
      { id: 'control', label: 'Give Cael the Chorus.', sub: 'Keep Vesper safe beneath one perfectly enforced peace.', lines: [
        L('ARI', 'You keep the city safe. But no more names erased. No more children who cannot open the door.'),
        L('CAEL', 'I can promise the first. I will try to learn the second.'),
        L('ARI', 'I will be here when you forget.')
      ] },
      { id: 'destroy', label: 'Break the transmitter.', sub: 'Deny the Chorus to everyone, including us.', lines: [
        L('ARI', 'No one gets this much power. Not you. Not me. Not the next person who thinks they are kind.'),
        L('CAEL', 'Then we had better start learning smaller ways to keep each other alive.'),
        L('ARI', 'We start with a rope. And breakfast.')
      ] },
      { id: 'shared', label: 'Let the people sing it.', sub: shared ? 'Carry Nim’s names and Sera’s local keys to every listening station.' : 'Needs 10 memories, 4 acts of help, Cael’s trust, Nim, and Sera’s truth.', disabled: !shared, lines: [
        L('ARI', 'Nim. Read the names. Vei, Bram—open every local channel. This is not Sera’s command anymore.'),
        L('CAEL', 'They will hear every voice. Even the ones calling us monsters.'),
        L('ARI', 'Especially those. We can be monsters who finally listened.'),
        L('NIM · BROADCAST', 'Elian Rill. Sera Vale. Mae Orro. Finch—'),
        L('CAEL', 'Ari Vale.'), L('ARI', 'Cael Vale. Now sing the fourth note with me.')
      ] }
    ] };
  }

  const endingNames = {
    free: ['A DOOR LEFT OPEN', 'The machines rested. The people did not always agree.'],
    control: ['THE PERFECT QUIET', 'The guns stopped before the cameras did.'],
    destroy: ['THE LONG MORNING', 'No command crossed the sky again.'],
    shared: ['A CHORUS OF NAMES', 'Peace arrived one voice at a time.']
  };
  function ending(id, run) {
    const base = endingNames[id] || endingNames.free;
    const lines = [];
    if (id === 'control') {
      lines.push('At 06:00 the border guns lowered. At 06:01 every street received a new curfew.');
      lines.push(run.flags.caelTrust ? 'Cael left Ari’s door unlocked. It was not freedom, but it was a beginning he had to practise.' : 'Cael offered Ari a room in the Keep. Ari took the one beside the archive, where the locks were oldest.');
      lines.push('Years later, children still played beneath the cameras. Cael always turned one away for four minutes.');
    } else if (id === 'destroy') {
      lines.push('The transmitter folded into the storm. Across the country, isolated armies became small, frightened things.');
      lines.push('Some stopped that morning. Some had fuel for another year. Ari walked toward every distant engine with a spool of red thread.');
      lines.push('Cael carried the rope. Neither of them called it redemption.');
    } else if (id === 'shared') {
      lines.push('Nim read until their voice broke. Other printers took over. The names crossed borders the armies had never managed to hold.');
      lines.push('Vei answered with water routes. Bram answered with repair frequencies. The Conductor asked every passenger where they wanted to go.');
      lines.push('Cael opened the Keep. He stood beside Ari with no mask while the city decided what came next.');
    } else {
      lines.push('The lullaby reached the western trenches at dawn. One by one, the machines sat down like tired animals.');
      lines.push(run.flags.caelTrust ? 'Cael opened the Keep before the first shot could test the silence. Ari was waiting on the other side.' : 'Cael left the Keep without telling Ari where he was going. Months later, a letter arrived with a familiar two-tap knock.');
      lines.push('There were arguments. There were border fires. There were also mornings when nobody fired at all, and people began to build around them.');
    }
    if (run.flags.bramRescued) lines.push('Bram returned to Lowhollow with a toolbox and no rank. Mae made him fix the school bell before she forgave him.');
    if (run.flags.garden) lines.push('Vei’s greenhouses reached the old front. The first tomato was still crooked. It was still shared.');
    if (run.flags.signal) lines.push('Sera’s maintenance recordings became public. No statue was built. Vei planted a tree instead.');
    if (run.flags.train || run.flags.dualRepair) lines.push('The Conductor’s new timetable had one instruction printed above every destination: PASSENGER’S CHOICE.');
    if (run.flags.nimHelp) lines.push('Nim published every recovered name. On the last page: “For Cael and Ari, who opened the door.”');
    lines.push('Ink kept the red thread. Crows are allowed one thing that shines.');
    return { id, title: base[0], subtitle: base[1], kind: id, lines };
  }

  G.Story = {
    memories, specials,
    event(id, run) {
      const fn = events[id];
      if (!fn) return null;
      const event = fn(run);
      if (event.follow) event.lines = event.lines.concat(event.follow);
      return event;
    },
    memory(id) { return memories[id] || specials[id] || null; },
    finale, ending,
    names: { ari: 'Ari Vale', ink: 'Ink', cael: 'Cael Vale', bram: 'Bram Rill', vei: 'Sister Vei', nim: 'Nim', mae: 'Mae Orro' }
  };
})(window.G);