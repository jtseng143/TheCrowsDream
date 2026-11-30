# Reconstruction status

This list tracks the full project restart. The current commit is an intermediate checkpoint: the legacy gameplay has been removed and the replacement runtime is still being connected.

## Done

- [x] Define the new story-first direction, six-chapter structure, character arcs, visual language, route philosophy, and four endings (`DESIGN.md`).
- [x] Commit and push the narrative/art blueprint (`4b34a9d`).
- [x] Remove the old knight, dungeon, relic-sacrifice, boss-rush, SVG sprite, and New Game+ systems.
- [x] Create the persistent journey model for choices, relationships, abilities, memories, keepsakes, checkpoints, accessibility, and endings.
- [x] Establish six distinct pastel/watercolor chapter palettes and narrative objectives.
- [x] Author all six exploration maps: Lowhollow, Glasswood, Drowned Line, Vesper, Chorus, and Dawn.
- [x] Add ground and elevated routes, ladders, moving platforms, hazards, gates, shelters, checkpoints, and chapter exits to the map data.
- [x] Add reactive route geometry and returning-character placements for Bram, Vei, the Conductor, and Nim.
- [x] Add the moving-train/flood chapter and the three-valve non-lethal Custodian route to the map data.
- [x] Write the main character scenes: evacuation, Ink’s rescue, Vei’s dilemma, Conductor’s dilemma, Nim’s press, Cael’s reunion, Sera’s archive, and the transmitter confrontation.
- [x] Write choice branches and follow-up dialogue with persistent consequences.
- [x] Write nineteen optional visual memories and two longer walk-through memory sequences.
- [x] Write Sera’s final letter and the free, controlled, destroyed, and earned communal ending variants.
- [x] Build the procedural watercolor environment renderer: layered skies, pigment washes, ruins, paper grain, terrain, weather, gates, hazards, and interactive props.
- [x] Add environmental storytelling props including the school bell, shared grave, ambulance, greenhouse, empty trains, propaganda, machine nursery, and letter tree.
- [x] Replace the knight with an articulated Ari rig featuring run, idle, jump/fall, glide, climb, interaction, dash, satchel, letter, hair, scarf, and changing posture.
- [x] Create Ink’s animated crow rig, including flight, postal band, and injured-wing state.
- [x] Create distinct NPC, drone, watcher, crawler, turret, projectile, Custodian, and dialogue-portrait renderers.

## In progress

- [ ] Connect the new content into a complete playable game.

## Still to do

### Movement and world systems

- [ ] Implement responsive platforming: acceleration, friction, coyote time, jump buffering, variable jump height, one-way platforms, and drop-through.
- [ ] Implement ladders, moving-platform carry, gaps, hazards, gliding, air/ground dash, and checkpoint respawning.
- [ ] Implement Ink’s companion movement and the repair-tool pulse.
- [ ] Implement patrol/watch/shoot behaviours, readable telegraphs, projectile reflection, and non-lethal stunning.
- [ ] Implement the flood chase and Custodian encounter, including both force and three-valve resolutions.
- [ ] Connect every gate, trigger, memory, keepsake, NPC choice, chapter exit, and finale interaction.

### Story presentation and interface

- [ ] Implement dialogue, non-blocking barks, choices, portraits, and cinematic camera framing.
- [ ] Implement illustrated memory tableaux and the two walk-through memory sequences.
- [ ] Implement title, chapter cards, location cards, objective display, HUD, prompts, transitions, pause notebook, map, people, controls, and settings.
- [ ] Implement ending presentation and journey statistics.
- [ ] Add keyboard and mouse menu support plus clear tutorial prompts.

### Runtime and presentation

- [ ] Build the new game-state controller and scene flow.
- [ ] Add versioned local saves and reliable Continue/checkpoint restoration.
- [ ] Connect the new chapter music identities and add companion/UI/pulse/paper sound effects.
- [ ] Retune the compositor and overlays for bright pastel output rather than the old dark vignette.
- [ ] Replace `index.html` and CSS with the new accessible entry point and remove all legacy script references.

### Validation and polish

- [ ] Add data validation for every map, trigger, memory, gate condition, checkpoint, and ending.
- [ ] Add movement, collision, choice, save, and encounter tests.
- [ ] Run browser smoke tests in Chromium with Canvas2D and check the WebGPU fallback path.
- [ ] Inspect screenshots at title, gameplay, dialogue, memory, boss, and ending states.
- [ ] Playtest and tune the critical path, optional routes, checkpoints, and action difficulty.
- [ ] Update `README.md`, controls, deployment notes, and estimated playtime from the finished implementation.
- [ ] Verify the production build and repository status, then commit and push the completed reconstruction.
