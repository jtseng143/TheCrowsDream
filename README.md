# The Crow's Dream

*A hand-painted side-scrolling elegy — a journey home, in reverse.*

You are an old knight standing in the last room of the world. The Sovereign is dead — or he will be, as soon as you finish this. Then you have to walk home. Backwards, through every dungeon you ever conquered, with less and less to carry.

Every dungeon ends at an altar where you must leave one relic behind. The relic you give up decides what the next dungeon costs you. Memory wisps hidden along the road show you the man behind the sword: the king he served, the city he burned, the woman he left, the apprentice he taught. The game ends when you reach your village. New Game + follows the apprentice, nine winters later, retracing the same road the other way — picking up everything the old man left, and learning what he could not say.

No engines, no runtime libraries. A WebGPU presentation pipeline and hand-painted SVG sprite assets live in the repository; the game renders at a high-resolution internal canvas and falls back cleanly to Canvas2D on browsers without WebGPU.

---

## Playing it

```bash
npm start            # http://localhost:8080
# or:
node serve.js 8080
# or any static server pointed at the repository root:
python3 -m http.server 8080
```

You can also open `index.html` directly — the game uses classic scripts, so `file://` works.

Click or press any key on the black card to enable audio. `M` mutes.

### Controls

| Key | Action |
| --- | --- |
| `A` / `D` or `←` / `→` | Walk |
| `Space` | Jump (press again in the air with the Gravewind Feather) |
| `J` or `Z` | Strike — three-hit chain, the third is a heavy |
| `K` or `X` | Guard — greatly reduces damage while the Shield is carried |
| `L` or `Shift` | Dash, with brief invulnerability |
| `H` or `Q` | Drink from the Vial of Last Light |
| `E` or `Enter` | Interact — shrines, altars, relics |
| `Esc` / `P` | Pause: inventory, controls, memories |
| `M` | Mute |

Menus accept arrows, `Enter`, and the mouse.

### The approach

A new run begins on the long processional stair *before* the Ashen Throne, not in the boss arena. Gold runes along the floor teach movement, jumping, striking, guarding, dashing and drinking, and three straw effigies let you practise the three-hit chain without dying. The tutorial stays out of the way once each lesson is learned, and a frail wraith at the end of the approach lets you read a real attack telegraph before the Sovereign. Skipping or walking past a lesson simply advances it; the training never blocks progress.

---

## Deploying to Cloudflare

The game is a static site **at the repository root** (`index.html` is the entry point). That means it works on any host without a build step: Cloudflare Workers, Cloudflare Pages, GitHub Pages, Netlify, or `python3 -m http.server`.

### Cloudflare Workers (recommended)

```bash
npm install          # installs wrangler
npm run deploy       # builds dist/ and runs wrangler deploy
npm run dev          # builds dist/ and runs wrangler dev
```

`npm run build` copies only the playable files (`index.html`, `css/`, `js/`, `assets/`, `_headers`, `.nojekyll`) into `dist/`. `wrangler.jsonc` serves that folder **and builds it automatically**, so a bare `npx wrangler deploy` also works — no separate build step is required in the Cloudflare dashboard:

```jsonc
{
  "name": "the-crows-dream",
  "build": { "command": "node tools/build.js" },
  "assets": {
    "directory": "./dist",
    "html_handling": "auto-trailing-slash",
    "not_found_handling": "single-page-application"
  },
  "observability": { "enabled": true }
}
```

This keeps `node_modules`, `README.md`, `serve.js` and tooling out of the upload. `dist/` is generated and git-ignored.

`_headers` sets conservative cache and security headers. First deploy needs `npx wrangler login` (or `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` in CI). Validate without uploading via `npm run build && npx wrangler deploy --dry-run`.

### Cloudflare Pages (Git integration)

If you connect the repository in the Cloudflare dashboard instead:

- Framework preset: **None**
- Build command: **`npm run build`**
- **Build output directory: `dist`**

(Alternatively, leave the build command empty and set the output directory to `/`, since `index.html` is also at the repository root.)

### GitHub Pages

Settings → Pages → Deploy from a branch → `main` → `/ (root)`. A `.nojekyll` file is included so the `js/`, `css/` and `_headers` paths are served verbatim.

### Any static server

```bash
npm start              # http://localhost:8080 (serve.js)
# or
python3 -m http.server 8080
```

If a host shows a directory listing or a 404 instead of the title screen, its document root is pointing at the wrong folder — it must serve the repository root where `index.html` lives, or the generated `dist/`. The game now shows a readable on-screen error instead of a black screen when a script fails to load.

**Cloudflare error: `The directory specified by the "assets.directory" field ... does not exist: /opt/buildhome/repo/dist`** — this happened when the dashboard deploy command was `npx wrangler deploy` but no build ran. The config now includes `build.command`, so the next deploy from this repository creates `dist/` automatically. If you still see it, confirm the deploy command is `npx wrangler deploy` (not `wrangler deploy` run from a subdirectory) and that the repository root contains `wrangler.jsonc` and `tools/build.js`.

---

## The relics

| Relic | What it does | What losing it costs |
| --- | --- | --- |
| **Blade of the Drowned Star** | Heavy three-hit strikes, longer reach | You fight with a chipped sword: roughly half damage, shorter reach |
| **Tidewalker Boots** | Cross deep water without drowning; fast swimming | Water slows you and your breath runs out |
| **Cinder Mantle** | Walk through lava and embers unharmed; +4 armour | Coal-fields burn you for as long as you stand in them |
| **Soul Lantern** | Far light radius; reveals the catacombs | The dark closes to a short radius; the dead can still see you |
| **Gravewind Feather** | Double jump | High ledges in the cliffs become out of reach |
| **Oathkeeper's Shield** | Guard cuts 80% of damage | Guarding only cuts 35% and burns stamina |
| **Vial of Last Light** | Three healing draughts per dungeon | No healing between shrines |

Carrying relics is also carrying weight: maximum vigor falls as the journey goes on (100 → 95 → 90 → 85 → 80), and the charms on the knight's belt disappear one dungeon at a time.

Shrines restore you fully, refill your draughts, and become your respawn point.


---

## Structure of a run

1. **The Ashen Throne** — *The Ordeal.* A long processional training approach, then a single arena, a three-phase Sovereign, and every relic you own. A farewell.
2. **The Ember Foundry** — *The Descent.* Lava basins, cinder hounds, Bellows the Cinder Warden.
3. **The Sunken Cistern** — *The Belly of the Deep.* Flooded floors; the Drowned Choir.
4. **The Whispering Catacombs** — *The Underworld.* Darkness, watchers, the Pale Mourner.
5. **The Windward Cliffs** — *The Return.* Updrafts and pits; Gale, the Last Herald.
6. **Crows' Rest** — *The Elixir.* A walk to the door, and the end.

Each dungeon is generated deterministically from its id, so the same dungeon is always the same place — but the *relics* you bring change how it plays. Five farewells, seven relics: you end with two.

New Game + (unlocked by finishing the first journey) starts you as the apprentice with only the two relics the old man kept. Dungeons run in reverse — Cliffs → Catacombs → Cistern → Foundry → Throne — and at each far altar sits the relic your master left there, restored to you. Recover all five and the second ending is different: the apprentice does what the old man could not, and says the king's name.

---

## Art direction

Inspired by the painted minimalism of *Gris* and the atmospheric silhouette work of *Hollow Knight*:

- **Watercolour first.** Broad translucent pigment washes, pigment granulation, torn paper texture, pooled corners and soft wet edges sit over the whole painting. The WebGPU pass adds low-frequency paper mottling; the Canvas2D fallback bakes a paper/pigment overlay so the style survives without a GPU.
- **Large landscapes, intricate architecture.** Each zone now opens onto a painted vista — mountain ranges, cloud seas, ruined aqueducts and a distant citadel — with colossal gothic halls, rose windows, pointed arches and processional stairs authored as SVG layers in `assets/sprites/`.
- **Readable combat.** Every enemy announces its attack with a colour-coded expanding ring, a rotating warning ring, a direction/target line, an explicit `! CHARGE / ! SHOT / ! CAST` label, and a health bar. Boss wind-ups also print their name (`SLAM`, `VOLLEY`, `DASH`, `SUMMON`, `SWEEP`) above the boss and in the HUD. Wind-up windows were lengthened so the tell can be seen, and hitting an enemy during a wind-up interrupts it.
- **Silhouette-first characters.** The knight is a dark cloak with a pale, expressionless mask and two ink-slit eyes; a crow rides on the shoulder. Enemies are tapered wraiths, lean hounds, slender archers and floating eyes, each with a single pale focal point.
- **Zone palettes as emotion.** Ember dusk for the throne, amber for the foundry, teal for the cistern, violet night for the catacombs, moonlit blue for the cliffs, peach dawn for home.
- **Minimal UI.** Thin lines, small caps, wide tracking, no boxes. Health and stamina are drawn as light, not bars in frames. The training card is a torn parchment strip rather than a modal.
- **Motion.** Cloth trails, afterimages, additive slash arcs, embers, drips, swaying grass, letterboxed chapter cards and memory vignettes.

---

## Story & the hero's journey

The five dungeons are deliberately mapped to the shape of a return: **Ordeal → Descent → Belly of the Deep → Underworld → Return → Elixir**.

Along the way, five memory wisps reveal the truth of the man:

- **The Order** — the Sovereign was King Oreth, his friend; the order to burn the grain city came in the knight's hand, not the king's.
- **The Plough** — the blade was forged from a farmer's ploughshare; he wanted to be a farmer.
- **Mira at the Water** — the woman he left, who pulled twelve children out of the flood while he held the gate.
- **Your Name** — the dead have already carved his name; he did not want to come home, he wanted to be finished.
- **The Light in the Window** — the final turn: he is not going home to die. He is going home to live.

Memory wisps are optional and permanent; collected fragments appear in the pause journal and change the epilogue. Whispers — non-blocking lines that appear as you walk — carry the smaller beats: the first sword still on the wall, the drowned counting names, the wind trying to turn him back. Each boss has a line too, and each farewell ends with a reflection that tracks the knight's arc from denial to acceptance.

In New Game + the same wisps are Wren's reading of the old man's journal, and the relics he recovers carry notes in the master's hand. The second journey is about inheritance: what gets passed on, and what has to be said out loud.

---

## Code map

```
index.html         page shell + HD canvas
css/main.css       letterboxed frame, boot overlay, WebGPU canvas layer
assets/sprites/    hand-painted SVG knights, creatures, wardens, relics, props
wrangler.jsonc            Cloudflare Worker + static assets config
serve.js                  zero-dependency local static server
tools/build.js            copies the playable site into dist/ for deploys
js/core/util.js    math, seeded RNG, colour helpers
js/core/gfx.js     HD scene + WebGPU bloom / grading / grain compositor
js/core/sprites.js SVG atlas loader and pose-aware sprite drawing
js/core/input.js   keyboard / pointer with edge detection
js/core/audio.js   procedural music (drones, plucks, drums) and SFX
js/core/fx.js      camera, particles, floating text, screen effects
js/data/items.js   the seven relics, effects and SVG icons
js/data/story.js   memories, whispers, reflections, epilogues
js/data/dungeons.js dungeons, bosses, palettes, chapter + intro text
js/game/backdrop.js painted parallax skies, ruins, arches, ridges
js/game/level.js   deterministic generation + painted terrain
js/game/player.js  physics, combat, status effects, the knight
js/game/enemy.js   four enemy behaviours, five wardens, projectiles
js/game/world.js   runtime, combat, lighting, story triggers
js/ui/ui.js        HUD, dialogue, memory vignettes, farewell, menus
js/main.js         scene flow, saves, New Game +, game loop
```

### Technical notes

- **WebGPU presentation, Canvas2D fallback.** The scene is painted at 1920×1080 (2× logical 960×540) and uploaded to a WebGPU compositor that adds bloom, ACES tonemapping, colour grading, chromatic aberration, unsharp masking, vignette, animated grain and dithering. If WebGPU is unavailable — or a device is lost — the same scene is drawn directly into an HD Canvas2D surface instead, so the game never greets the player with a black screen. `?renderer=2d` forces the fallback for diagnostics.
- **HD by default.** The visible canvas matches its CSS box × devicePixelRatio (capped at 2560×1440). Dynamic resolution keeps a 60 fps target on software renderers without changing the game's logical coordinates.
- **SVG sprite art.** Knights, apprentices, all four enemies, all five wardens, relics, shrines, altars, trees, lamps, gates, statues and village props are authored as layered SVG files under `assets/sprites/` and drawn at runtime. Vector fallbacks remain in the entity code, and a missing asset can never blank the screen.
- **Deterministic generation.** `mulberry32` seeded per dungeon keeps layouts stable across deaths and reloads.
- **Procedural audio.** A step sequencer schedules drones, plucks and percussion per dungeon from WebAudio oscillators, plus synthesized hits, stingers and UI sounds. No audio files.
- **Save data** lives in `localStorage` under `crowsdream.save.v2` (run, relics left behind, memories, NG+ unlock). Starting a new journey clears the old run.
- **Debug hooks** (`window.__CROWS`) exist for automated checks: `jump(id, opts)`, `fight()`, `win()`, `altar()`, `village()`, `ending()`, `skip()`. They are inert unless called.

---

## Design notes

The farewell is the heart of the game. The fantasy is not "get stronger" but "decide what you can live without". Because every relic is both a movement tool and a combat tool, there is no strictly correct answer — and shrines mean a bad guess is survivable rather than fatal.

The altar only lets you choose from what you still carry, and the omen above it is deliberately vague. Leave the lantern before the catacombs and the dungeon becomes a crawl. Leave the boots before the cistern and you will swim badly and hate it. Leave the vial and every shrine becomes a longer walk.

Story never stops the platforming for long: memory vignettes are short, whispers are non-blocking, and the farewell is the only place the game asks you to sit still and decide.

And the knight's belt keeps a charm for everything he still carries. It gets emptier every dungeon. By the last door, there are two left.
