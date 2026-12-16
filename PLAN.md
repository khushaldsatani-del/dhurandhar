# PLAN — Operation Dhurandhar

> The build roadmap and the master index of every version, mission and scene.
> Full scene detail lives in `docs/versions/vN/`. Canon lives in `STORYLINE.md`. Rules are in `RULES.md`.

**Status key:** ⬜ not started · 📝 story planned · 🎬 screenplay written · 🔨 in build · ✅ playable

---

## 1. Build roadmap

| Phase | What | Output | Status |
|---|---|---|---|
| 0 | Project setup | This folder, tech installed, rules, storyline, plan | ✅ |
| 1 | Story lock for V1 | Answer the Open Questions in `STORYLINE.md` | 🔨 (M01 items done) |
| 2 | V1 screenplays | `docs/screenplays/v1/m01…m07.md` with full dialogue | 🔨 M01 done |
| 3 | Core systems | Dialogue, cutscene, explore/interact, phone, save/flags, HUD | ✅ |
| 4 | Vertical slice | **M01 fully playable** with art, music and ride | 🔨 playable with placeholder art; needs real art + music |
| 5 | V1 systems | Drive, training, observe puzzles, combat sim, chase | ⬜ |
| 6 | V1 production | M02–M07 playable | ⬜ |
| 7 | V1 polish and release | Menus, saves, chapter select, audio pass, playtest | ⬜ |
| 8+ | V2, V3, V4 | Same loop: story, screenplay, build, polish | ⬜ |

**Look and feel:** full **3D** (Three.js): third-person on foot with cutaway interiors, a chase camera on vehicles (plus helmet view), a GTA-style minimap with GPS route, and procedural low-poly Delhi. Real 3D models (glTF) can replace the code-built ones later.

## 2. Gameplay systems (built once, reused in all 28 missions)

| System | Folder | First needed in | Status |
|---|---|---|---|
| Explore / interact | `src/systems/` | M01 | ✅ |
| Dialogue and choices | `src/systems/` | M01 | ✅ |
| Cutscene player | `src/systems/` | M01 | ✅ |
| Phone (messages and calls) | `src/systems/` | M01 | ✅ |
| Lifestyle (eat, sleep, clothes, shops) | `src/systems/` | M01 | 🔨 basic (clothes, breakfast) |
| Driving (bike and car) | `src/systems/` | M01 | ✅ bike: grip/drift physics, boost, horn, engine sound, skid marks, reactive traffic, cows, potholes · car later |
| Save, flags and decisions | `src/core/` | M01 | ✅ |
| Adult language (18+) toggle + age check | `src/core/Settings.ts` | M01 | ✅ |
| Character portraits | `public/assets/portraits/` | M01 | ✅ original cartoon SVGs |
| Hindi voice (audio files) + English subtitles | `src/core/Voice.ts`, `tools/voice/` | M01 | ✅ prototype voices (non-commercial) · production voices later |
| Observation / memory puzzles | `src/systems/` | M02 | 🔨 first version (claim #4471 in M01) |
| Training challenges (timed, stamina) | `src/systems/` | M03 | ⬜ |
| Combat (fictional sim) | `src/systems/` | M03 | ⬜ |
| Chase (pursuit AI) | `src/systems/` | M07 | ⬜ |
| Free roam (on foot + vehicles, waypoint, time of day) | `src/missions/freeroam/` | — | ✅ |
| Radio (generated stations + Self Radio) + ambience | `src/core/Radio.ts`, `Ambience.ts` | M01 | ✅ |
| Mission rules (timer, damage, fail/retry, chase, tail) | `src/gameplay/`, M01 scenes | M01 | ✅ |
| Cover / suspicion meter | `src/systems/` | V2 | ⬜ |
| Stealth | `src/systems/` | V2 | ⬜ |
| Intel tools (camera, bug, transmit) | `src/systems/` | V2 | ⬜ |

---

## 3. Versions

| Version | Title | Missions | Status |
|---|---|---|---|
| V1 | The Beginning — Entering the Unknown | 7 | 📝 |
| V2 | Deep Cover — Building the Network | 7 | ⬜ |
| V3 | The Exposure — Everything Is at Risk | 7 | ⬜ |
| V4 | The Final Operation — The Ultimate Mission | 7 (M28 = finale) | ⬜ |

---

## 4. VERSION 1 — THE BEGINNING · scene index
Full detail: [`docs/versions/v1/VERSION-1-PLAN.md`](docs/versions/v1/VERSION-1-PLAN.md)

### M01 — The Ordinary Life · 2/10 · 20–25 min · ✅ playable (placeholder art)
Screenplay: [`docs/screenplays/v1/m01-the-ordinary-life.md`](docs/screenplays/v1/m01-the-ordinary-life.md) · Code: `src/missions/v1/m01-ordinary-life/`
| Scene | Name | Systems |
|---|---|---|
| 1.1 | Opening cinematic: sunrise city, V.O., the alarm, "Office nahi jaana kya?" | Cutscene |
| 1.2 | First control: explore the apartment (phone, wardrobe, TV, photos, balcony) | Explore, Lifestyle |
| 1.3 | Breakfast with Anita, TV news, first bike ride, Hamza's "10 minutes away" call | Dialogue, Drive |
| 1.4 | Office: Hamza, then claim #4471 (spot the lie) | Explore, Dialogue, Observe |
| 1.5 | Evening chai; Hamza steps away; the stranger's envelope | Cutscene |
| 1.6 | Night call: "Your life may change." | Phone, Cutscene |

### M02 — The Selection · 5/10 · 30–35 min · 📝
| Scene | Name | Systems |
|---|---|---|
| 2.1 | Office building, elevator down: "Something you were never supposed to see." | Explore, Cutscene |
| 2.2 | Vikram: "Pakistan." "Are you serious?" "Completely." | Dialogue |
| 2.3 | Five assessments: observation, memory, communication, decision, pressure | Observe, Training |
| 2.4 | The failure. Meera: "Knowing when not to act." | Cutscene |
| 2.5 | The offer. Arjun asks for time. | Dialogue |
| 2.6 | Home: "How was your day?" "Different." | Cutscene |

### M03 — The Making of an Agent · 7/10 · 40–50 min · 📝
| Scene | Name | Systems |
|---|---|---|
| 3.1 | Academy arrival: "Welcome to paradise!" | Cutscene |
| 3.2 | Physical training (stamina) | Training |
| 3.3 | Observation and intelligence (detective-style) | Observe |
| 3.4 | Language: "That wasn't an accent. That was an emergency." | Dialogue |
| 3.5 | Driving academy (car and bike) | Drive, Training |
| 3.6 | Combat and survival sim | Combat |
| 3.7 | Final combined evaluation with Hamza | All |
| 3.8 | Result: "Nobody is. But you're getting there." | Cutscene |

### M04 — The Final Briefing · 8/10 · 30–40 min · 📝
| Scene | Name | Systems |
|---|---|---|
| 4.1 | Emergency meeting: The Black Crescent revealed | Phone, Cutscene |
| 4.2 | Understanding the assignment | Dialogue |
| 4.3 | The new identity file | Explore |
| 4.4 | Fictional PM receives the update | Cutscene |
| 4.5 | "What happens if I cannot come back?" | Dialogue |
| 4.6 | HQ free roam, goodbye call, Hamza's gift | Explore, Dialogue |
| 4.7 | Real identity sealed in a file | Cutscene |

### M05 — The Point of No Return · 8/10 · 30–40 min · 📝
| Scene | Name | Systems |
|---|---|---|
| 5.1 | Last morning in silence. Hamza: "Don't forget who you are, idiot." | Explore, Phone |
| 5.2 | Breakfast with Anita: the promise to call ★ choice | Dialogue |
| 5.3 | Last ride past M01 places to the airport | Drive |
| 5.4 | The airport, a look back | Explore |
| 5.5 | Vikram's call: "They never do." | Phone |
| 5.6 | The flight and V.O. | Cutscene |
| 5.7 | Turbulence and the two strange passengers | Observe |
| 5.8 | The city through the clouds | Cutscene |

### M06 — A Stranger in a Strange Land · 9/10 · 40–50 min · 📝
| Scene | Name | Systems |
|---|---|---|
| 6.1 | Arrival at the foreign airport | Explore |
| 6.2 | Ride into the living city | Cutscene |
| 6.3 | First shop: "New in the city?" | Dialogue |
| 6.4 | The new apartment | Explore, Lifestyle |
| 6.5 | First evening out and the spicy dish: "Welcome to the city!" | Explore, Lifestyle |
| 6.6 | The same vehicle, twice | Observe |
| 6.7 | Vikram: "Tomorrow begins your real assignment." | Phone |
| 6.8 | A faceless watcher | Cutscene |

### M07 — A New Life Begins · 10/10 · 45–55 min · 📝
| Scene | Name | Systems |
|---|---|---|
| 7.1 | First morning: "Don't rush anything." | Lifestyle, Phone |
| 7.2 | Meeting Sameer | Explore, Dialogue |
| 7.3 | The market incident ★ choice | Dialogue |
| 7.4 | Photo message, the location, the name **RAZA** | Phone, Observe |
| 7.5 | Tea with Sameer (the quiet heart) | Dialogue |
| 7.6 | Followed: city chase | Chase |
| 7.7 | HQ silent: "Welcome to the city, Arjun." | Phone |
| 7.8 | Curtains close. "Did you know about this?" | Cutscene, Phone |
| 7.9 | **Cliffhanger:** SUBJECT ARJUN RATHORE · UNDER OBSERVATION | Cutscene |

**V1 ending:** Arjun's identity is compromised before his real operation has even begun.

---

## 5. VERSION 2 — DEEP COVER · ⬜
*To be planned after V1 screenplays. Must address who knows Arjun's name, deepen Sameer, bring in Raza, and end on a major betrayal or revelation.*

## 6. VERSION 3 — THE EXPOSURE · ⬜
## 7. VERSION 4 — THE FINAL OPERATION · ⬜

---

## 8. Immediate next steps
1. **You:** play M01 (`npm run dev`) and give feedback on feel, pacing and jokes.
2. **You:** approve or reject the proposed Hamza twist (STORYLINE §5) and pick the foreign city's name.
3. Write the M02 screenplay (`docs/screenplays/v1/m02-the-selection.md`).
4. Build M02: underground HQ, the five assessments (observation and memory system), the Meera scene.
5. Art direction pass: choose a style and replace placeholder sprites (same texture keys).
