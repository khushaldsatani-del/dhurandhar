# Operation Dhurandhar (working title)

A cinematic, story-driven Indian spy-action browser game: 4 versions × 7 missions = 28 missions.

## Start here
| File | Purpose |
|---|---|
| `STORYLINE.md` | Story canon: world, characters, timeline, mysteries, decisions, open questions |
| `PLAN.md` | Build roadmap and the index of every version, mission and scene |
| `RULES.md` | Story, legal, gameplay and code rules |
| `docs/versions/v1/VERSION-1-PLAN.md` | Full Version 1 scene-by-scene plan |

## Run the game
```bash
npm install
npm run dev      # play in the browser at http://localhost:5173
npm run build    # type-check + production build
npm run preview -- --host   # serve the built game (also to other devices)
```
**Controls:** WASD move · SHIFT jog · E interact · F get on/off vehicles (free roam) · TAB phone · mouse or Q/R look · Space/Enter next line · V voice on/off · L dialogue language (Hindi/English) · T English subtitles · G adult language (18+)
**Driving:** W gas · S brake/reverse · A/D steer · SPACE handbrake (drift) · SHIFT boost · H horn · C camera (chase / far / helmet) · M map (click to set a waypoint) · Q/R change radio station · N next song · K time of day (free roam)

**Modes:** *New game* plays the story (Mission 1). *Free roam Delhi* lets you go anywhere on foot, by bike or in parked cars.

**Radio:** three original stations generated live in code, plus **Self Radio**: on the title screen choose *Self Radio: add your songs* and pick audio files from your computer. They stay in your browser and are never uploaded, and the game plays the hook (about 45 s) of each. Copyrighted songs are not shipped with the game.

**Dev shortcuts:** `http://localhost:5173/?scene=M01Ride` jumps straight to any scene (keys: `M01Opening`, `M01Apartment`, `M01Ride`, `M01Office`, `M01Night`).
**Automated playtest:** with `npm run dev` running, `node tools/playtest-m01.cjs` plays all of Mission 01 and saves screenshots to `tools/.shots/`.

## Folder map
```
dhurandhar/
├── STORYLINE.md  PLAN.md  RULES.md  README.md
├── docs/
│   ├── versions/v1..v4/        # scene-by-scene plan per version
│   ├── screenplays/v1/         # full dialogue scripts per mission
│   ├── characters/             # character sheets & art direction
│   └── ASSET_CREDITS.md        # every asset's source & licence
├── src/
│   ├── main.ts                 # entry point
│   ├── core/                   # save/load, decision flags, event bus, game state
│   ├── systems/dialogue/       # dialogue data types (clean + 18+ variants)
│   ├── missions/v1/mNN-…/      # one folder per mission: steps, triggers, map hookups
│   ├── engine/                 # Three.js renderer + loop, scenes, input, tweens, collision
│   ├── world/                  # 3D builders: Delhi city + road graph, apartment, office, people, vehicles, textures, sky
│   ├── gameplay/               # bike physics, chase camera, traffic, pedestrians, GPS route, on-foot controls
│   ├── ui/                     # DOM overlay: HUD, dialogue, phone, cinematics, GTA-style minimap, speedometer, menus
│   └── data/                   # characters, dialogue (by version), items
├── public/assets/              # sprites, tilesets, maps, ui, cutscenes, fonts, audio/*
└── tools/                      # helper scripts (asset processing etc.)
```

**Stack:** Three.js (3D) · TypeScript · Vite · HTML/CSS overlay UI. 3D models are built in code for now; real models (glTF) can replace them later.
