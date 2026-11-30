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
```
**Controls:** V Hindi voice on/off · T English subtitles on/off · G adult language (18+) · WASD/arrows move · E interact · TAB phone · Space/Enter advance dialogue · on the bike: W throttle, S brake, A/D steer, Space handbrake (drift), Shift boost, H horn.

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
│   ├── config/                 # game config (size, physics, scene list)
│   ├── core/                   # save/load, decision flags, event bus, game state
│   ├── systems/                # reusable gameplay: dialogue, cutscene, drive, chase, phone…
│   ├── scenes/                 # Phaser scenes (boot, title, menus, world)
│   ├── missions/v1/mNN-…/      # one folder per mission: steps, triggers, map hookups
│   ├── maps/                   # code-built placeholder maps (Delhi flat, streets, office)
│   ├── ui/                     # HUD, phone UI, dialogue box, menus
│   └── data/                   # characters, dialogue (by version), items
├── public/assets/              # sprites, tilesets, maps, ui, cutscenes, fonts, audio/*
└── tools/                      # helper scripts (asset processing etc.)
```

**Stack:** Phaser 4 · TypeScript · Vite. Maps can be drawn in the free [Tiled](https://www.mapeditor.org/) editor and exported as JSON into `public/assets/maps/`.
