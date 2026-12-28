# RULES — Operation Dhurandhar

These rules apply to every story document, screenplay, mission and line of code in this project.
If a new idea breaks a rule, either change the idea or change the rule here first. Never break a rule silently.

---

## 1. Source of truth

| File | What it holds | Who wins in a conflict |
|---|---|---|
| `STORYLINE.md` | The canon: world, characters, what has happened | **Highest.** If it's not here, it isn't canon. |
| `PLAN.md` | Build roadmap, mission and scene index, progress | Follows STORYLINE |
| `docs/versions/vN/` | Full scene-by-scene plan for one version | Follows STORYLINE |
| `docs/screenplays/vN/` | Full dialogue scripts per mission | Follows the version plan |
| `src/data/` | Game data (dialogue, characters, missions) | Must match the screenplay |

- Any change to a character, event or name is made in `STORYLINE.md` **first**, then everywhere else.
- Every unresolved creative question goes in the **Open Questions** section of `STORYLINE.md`. Don't decide it quietly inside a screenplay.

## 2. Story structure (fixed)

1. Exactly **4 versions**, exactly **7 missions** each, **28 total**.
2. Every mission has a unique title.
3. Every mission has a clear beginning, middle and ending.
4. Every mission must move the main story forward. No filler missions.
5. Versions 1–3 end on a cliffhanger. Version 4 ends with a complete, satisfying conclusion.
6. Mission 28 must be clearly the longest and most ambitious mission in the game (6–8 stages).
7. No two missions in a row may use the same main gameplay type.

## 3. Every mission must contain

1. Opening scene
2. Mission introduction (the player knows the goal)
3. Playable section
4. Character interactions
5. At least one memorable event
6. A climax
7. A closing cinematic

## 4. Continuity rules

- Never change Arjun's personality randomly. He is intelligent, observant, funny, sometimes impulsive and overconfident, and emotionally attached to people.
- Keep all names, ages and relationships consistent with `STORYLINE.md`.
- Characters remember earlier conversations and events.
- Important player decisions are recorded (see §8) and must have consequences later.
- Arjun is **not unbeatable**. The player must experience failure as well as success.
- Supporting characters must have their own goals and arcs. They are not decoration.
- **Version 1 locks:**
  - Don't reveal Raza's full identity.
  - Don't reveal the full Black Crescent conspiracy.
  - Sameer's true importance stays a mystery.
  - Version 1 is about an ordinary man becoming an undercover officer. It is not about winning.

## 5. Tone

- Target mix: roughly **70% thriller, 20% emotion, 10% humour**.
- Humour comes from character (Hamza, Sameer, Arjun's banter), never from mocking a culture or a people.
- Dialogue should sound like people talking, not like mission instructions. Natural Hindi/Urdu words in English lines are welcome ("Bhai", "Bas five more minutes").
- Suspense is built by withholding information, not by confusing the player.

## 6. Real-world and legal rules (non-negotiable)

- **Original work only.** *Dhurandhar* (the film) is an atmosphere reference. Don't copy its characters, plot beats, scenes, dialogue, posters, title styling or music.
- **"Operation Dhurandhar" is a working title.** Plan a final name before any public release.
- **No real politicians.** The Indian Prime Minister is a fictional character. No real-person cameos (including Narendra Modi) or real likenesses.
- **Fictional organisations only.** No real intelligence agencies (no RAW, ISI, etc.) and no real militant groups. Use fictional names (e.g. *The Black Crescent*).
- **Fictional city.** The foreign setting is a fictional city in a Pakistan-inspired region. Real-world geopolitical events are fictionalised.
- **Ordinary people are human.** Local residents are diverse, warm, funny and ordinary. The enemy is a specific criminal network, not a country, people or religion.
- **No propaganda.** National stakes are shown through people, not speeches.
- **No real-world tactical instruction.** Combat, weapons, tradecraft and driving are game mechanics, not how-to guides.
- **Music:** original compositions only. Licensed tracks only with written rights.
- **Assets:** only original, commissioned or properly licensed art, audio and fonts. Record every asset's source and licence in `docs/ASSET_CREDITS.md`.

## 7. Gameplay rules

- Difficulty comes from **variety** (time pressure, observation, dialogue choices, limited resources, multiple objectives, emotional decisions), not just stronger enemies.
- Difficulty ratings are relative within a version. A "10/10" in Version 1 is easier than an average Version 4 mission.
- Failing a training challenge reduces a score. It does not hard-stop the mission unless the screenplay says so.
- Every mission is built from the shared gameplay **systems** (see §9). If a mission needs a new mechanic, it's added as a reusable system, not hard-coded into one mission.
- Lifestyle actions (eat, sleep, change clothes, phone, shops, NPC talk) exist throughout, not just in Mission 1.

## 8. Decisions and consequences

- Every meaningful choice gets a **flag ID** in the form `v1_m07_market_choice`.
- All flags are listed in `STORYLINE.md` → *Decision Ledger*, with where they pay off.
- Keep it focused: about 5–8 major decisions per version.

## 9. Code and folder rules

- Stack: **Three.js (3D) + TypeScript + Vite**, UI as HTML/CSS overlay. Run `npm run dev` to play and `npm run build` to check.
- **Content lives in data, not code.** Dialogue, mission steps, characters and items go in `src/data/` and `src/missions/`. Systems in `src/systems/` read that data.
- One folder per mission: `src/missions/v1/m01-ordinary-life/` etc.
- File names: `PascalCase.ts` for classes and scenes, `kebab-case` for folders and data files.
- Use `@/` imports (for example `@/systems/DialogueSystem`).
- `npm run build` must pass before any commit.
- Assets go under `public/assets/<type>/`. File names are lowercase-kebab, e.g. `v1-m01-apartment-tileset.png`.

## 9b. Voice & language
- The game has **two voice tracks: Hindi and English** (player picks; `L` toggles) plus optional English subtitles. Every dialogue line has English `text` and Hindi `hi`; both are spoken. See `docs/VOICE.md`.
- English lines are natural **Indian English** (they are spoken too), not word-for-word translations.
- Every spoken line ships as an audio file. Regenerate voice after any dialogue change.
- Prototype voices are non-commercial. Replace them before release.
- Never ship a line without a Hindi version.

## 9c. Adult language (18+)
- The game has an **18+ adult-language mode** (Hindi gaali). It is asked once (age check) on the first new game and can be toggled with `G`.
- Every gaali line is written with `G(...)`: a **clean version and an 18+ version**. Clean mode must always work.
- Target: about 25% of conversational lines have an 18+ version (lowered from 60% after playtest feedback: too much felt forced). Mothers do not swear; gaali comes mostly from Hamza, angry drivers and Arjun under stress. Suspense beats (stranger, mystery caller) and emotional beats (Papa's photo) stay clean on purpose.
- Gaali is for comedy and anger between characters. **Never** use communal, caste, religious, regional or national slurs, nothing aimed at Pakistanis or Muslims as a people, and no sexual violence.
- Maa swears "mom-style" only (haraamkhor, nalayak, ullu ke patthe). Hamza, street people and villains swear the hardest.

## 9d. Real people & likeness
- No real actors' or public figures' photos, faces or likenesses for characters. Every portrait is original art (`public/assets/portraits/`).

## 10. Workflow

1. Story first: STORYLINE, then the version plan, then the screenplay for one mission.
2. Then build that mission, using existing systems wherever possible.
3. Play it end to end, then update the status in `PLAN.md`.
4. One mission at a time. Don't start Mission N+1's build until Mission N is playable.
