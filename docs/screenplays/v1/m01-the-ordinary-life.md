# SCREENPLAY — V1 · MISSION 01 · THE ORDINARY LIFE

> Source of truth for in-game dialogue: `src/data/dialogue/v1/m01.ts`. Keep the two in sync.
> Plan: `docs/versions/v1/VERSION-1-PLAN.md` · Canon: `STORYLINE.md`
> **Status:** 🎬 first draft, built into the game (placeholder art)
> **18+:** most lines also have an adult-language (gaali) version in `src/data/dialogue/v1/m01.ts` (`G(...)` lines).
> **Hindi:** every line's spoken Hindi version is in `src/data/dialogue/v1/m01.ts` (the `hi` field).

**Length:** 20–25 min · **Difficulty:** 2/10 · **Teaches:** walking, interacting, phone, dialogue choices, bike riding, observation
**Characters:** Arjun Rathore, Anita Rathore (Maa), Hamza Ali, the Stranger, the Unknown Caller

**Design choice:** the envelope handover happens in the **evening at the tea stall outside the office**, with Hamza briefly away on a phone call. This merges plan scenes 1.4 and 1.5 and quietly seeds a question for later: *was Hamza's call a coincidence?* (He turns up at the academy in M03 "already there".)

**Hamza is Arjun's colleague** at the insurance firm in M01. In M03 he turns out to have been recruited first. This is a proposed twist that needs your approval.

---

## SCENE 1.1 — OPENING CINEMATIC
*Black screen. Sound cues appear as captions.*

> [Birds singing] · [A distant train] · [Morning traffic] · [A radio, softly] · [A phone vibrating]

**V.O. (ARJUN):** Every country has secrets.
**V.O.:** Some secrets are protected by walls.
**V.O.:** Others are protected by people nobody knows.

*Sunrise over Delhi: shops opening, a newspaper cyclist, a chai seller, office workers, a train on the horizon. The camera settles on a modest apartment block.*

**TITLE CARD:** 6:15 AM · NEW DELHI · DAY 1

## SCENE 1.2 — THE APARTMENT (player control)
*Bedroom. The phone alarm is buzzing on the side table.*

**ARJUN** *(into pillow)*: Bas five more minutes…
**MAA** *(O.S., kitchen)*: ARJUN! Office nahi jaana kya?
**ARJUN** *(sitting bolt upright)*: Jaa raha hoon, Maa! Going!

**OBJECTIVE:** Get ready for work. (Change clothes · Breakfast with Maa)

| Object | Arjun says |
|---|---|
| Phone (side table) | Opens the phone: messages from Hamza, the family group and the bank (see below). |
| Wardrobe | *Changes into a work shirt.* "Investigator mode. Very professional. Very ironed. …Mostly ironed." |
| Mirror (bathroom) | "Not bad, Rathore. Not bad at all." *(beat)* "The hair needs a different plan." |
| Fridge | "Milk, eggs, three-day-old dal… and Maa's 'do not touch' pickle. Respect." |
| Laptop (desk) | "Claim #4471. Scooter 'stolen' from a locked garage. Something about it smells wrong. Later." |
| TV | Morning news (see the breakfast scene). |
| Family photographs | "Me, aged nine, on Papa's shoulders. He's looking away from the camera. He always did that." *(beat)* "Twenty years since he left for that 'posting'. Nobody ever told us where." |
| Balcony | "Delhi waking up. Horns, chai, pigeons, chaos. Home." |
| Bathroom sink | "Brush. Splash. Human again." |
| Front door (before ready) | **MAA:** "Without breakfast? Sit down!" / "In a vest? To office?!" |

**PHONE MESSAGES**
- **Hamza:** Bhai aaj late mat aana. Bhalla sir is in a MOOD. · Also you owe me 200 rupees. · Also 300 from last week. Total 500. Math.
- **Rathore Family 👨‍👩‍👦:** **Pinky Didi:** Wedding cards are printed!!! 14th. NO EXCUSES Arjun. · **Maa:** He will come. 🙏
- **NorthStar Bank (fictional):** Your a/c XX2209 balance is ₹3,212.40.

## SCENE 1.3 — BREAKFAST
*Kitchen. Maa is at the stove. The TV murmurs in the living room.*

**MAA:** Finally. Sit. Aloo paratha, and don't say you're not hungry.
**ARJUN:** I never say that. You've confused me with a better son.
**MAA:** Will you be home for dinner tonight?

**CHOICE** (flag `v1_m01_dinner`)
1. "I'll try, Maa. Promise." → **MAA:** "Your 'try' is famous in this colony."
2. "Don't wait for me, it'll be late." → **MAA:** "I always wait. That's my job."

**TV ANCHOR:** …and in breaking news, security agencies are investigating an unexplained breach at a border logistics hub. Officials refused to comment on reports of…
*Arjun stops chewing and watches.*
**MAA** *(switching the channel)*: Enough bad news before breakfast. *(a cooking show plays)* See, this man makes paneer. Peaceful.
**ARJUN:** Maa, that was important.
**MAA:** Paneer is also important.

**OBJECTIVE:** Leave for work.

## SCENE 1.3b — THE RIDE
*Outside the building. Arjun's motorcycle. Player control: riding.*
**OBJECTIVE:** Ride to the office (follow the marker).

*Around the main road, his earpiece buzzes.*
**HAMZA:** Bhai, where are you?
**ARJUN:** Coming.
**HAMZA:** You said that twenty minutes ago!
**ARJUN:** Traffic.
**HAMZA:** You live TEN minutes away!
**ARJUN:** Delhi traffic, Hamza. Ten minutes is a philosophy, not a measurement.
**HAMZA:** Bhalla sir is asking for you. Fly.

*Bumping pedestrians gets you lines like "Arre bhai, dekh ke!" and "Oye hero, slow!"*

## SCENE 1.3c — THE CHAIN-SNATCHER (mission beat)
*On the Main Road a man on a scooter rips a purse off an aunty's shoulder.*
**AUNTY:** Thief! Thief! He's taken my purse!
*Objective: catch him by ramming him off his scooter. If he gets more than ~150 m ahead for 8 s he escapes, and the story simply continues (flag `v1_m01_snatcher_escaped`). The ride timer pauses during the chase.*
**SNATCHER:** Sorry bhai, sorry! It was a mistake! / **ARJUN:** The purse. Now.
*A text arrives from an unknown number: "Nice reflexes, Mr. Rathore." (+40 s on the clock.)*

**Mission rules for the ride:** 210 s to beat Bhalla to the office. Running late is a story consequence (flag `v1_m01_late`), not a game over. Crashes damage the bike; a wreck fades out and respawns you at the last auto-checkpoint (saved every 15 s of clean riding).

## SCENE 1.4 — THE OFFICE
*Claims department. Fans, files, a fridge with someone's tiffin. Bhalla sir's cabin door is shut.*
**OBJECTIVE:** Find Hamza.

**HAMZA:** Mr. Arjun Rathore, arriving at 10:05 like a VIP.
**ARJUN:** Did Bhalla sir notice?
**HAMZA:** He noticed. He wrote it in his little diary. Your name is in that diary more than his wife's.
**HAMZA:** Anyway. Weekend. Pinky Didi's wedding is on the 14th, na? You're dancing.
**ARJUN:** I don't dance.
**HAMZA:** At a Punjabi wedding, nobody asks if you dance. You just get pulled in.
**HAMZA:** Also, 500 rupees.
**ARJUN:** Put it in Bhalla sir's diary.

**OBJECTIVE:** Review today's claim file at your desk.

**CLAIM #4471:** *Mr. S. Gupta states his **petrol** scooter was stolen from his locked garage between 11 PM and 6 AM. He was asleep and heard nothing. Garage lock: intact. Attached photo: an empty garage, and an **electric-scooter charger** plugged into the wall socket, its light still on.*

**ARJUN (thinking):** Something here doesn't fit…

**CHOICE: what's wrong?** (flag `v1_m01_claim_first_try`)
1. The lock is intact. → *Locks can be picked. Not enough.* (Try again.)
2. He heard nothing. → *Plenty of people sleep through anything. Not enough.* (Try again.)
3. **The charger. His scooter runs on petrol, so why is an EV charger switched on in his garage?** Something else is parked there at night. He's probably sold the scooter and bought an electric one. ✔

**HAMZA** *(leaning over)*: How do you DO that?
**ARJUN:** People lie with stories. Details don't know how to lie.
**HAMZA:** Write that on a T-shirt.

## SCENE 1.5 — THE TEA STALL
**TITLE CARD:** 6:40 PM
**HAMZA:** Chai. My treat. Which means your treat.
**OBJECTIVE:** Chai with Hamza at the tea stall.

*At the stall. The chaiwala pours two cups. Hamza's phone buzzes. He glances at it a beat too long.*
**HAMZA:** One minute, bhai. *(walking off)* Haan… haan, bol…

*A man in a plain grey shirt, who has been sitting on the bench the whole time, stands up.*
**STRANGER:** Mr. Rathore?
**ARJUN:** Yes?
*He holds out a plain envelope. Arjun takes it. The man walks off into the traffic without another word.*
**ARJUN:** Excuse me, who are…
*He's gone.*

*Hamza comes back.*
**HAMZA:** Who was that?
**ARJUN** *(pocketing the envelope)*: Nobody. Wrong person.
**HAMZA** *(looking at the road, a little too long)*: …Hm. Okay. Drink your chai, it's getting cold.

## SCENE 1.5b — THE TAIL (mission beat)
*After the envelope, Arjun follows the stranger instead of letting him vanish.*
*Rules: closer than 2.5 m, or within 5.5 m when he stops and looks back, means spotted; more than 28 m away for 6 s means lost. Either one restarts the tail from the last corner he reached, not from the start.*
**STRANGER** *(if he spots you)*: Mr. Rathore. Go home.
*He gets into a black SUV with **no number plate** and drives off.*
**ARJUN (thinking):** Who drives around Delhi with no number plate?
*Back at the stall:* **HAMZA:** Where did you run off to? Your chai's gone cold.

**Investigation rules (1.4):** claim #4471 is now three questions (what's wrong, what happened, what goes in the report). Wrong calls cost nothing but pride: after two misses on one question, Hamza taps the right answer as a hint. No fail state.

## SCENE 1.6 — NIGHT
**TITLE CARD:** 11:20 PM
*His bedroom, dark. Maa is asleep. The envelope is on the bed.*
**OBJECTIVE:** Open the envelope.

**NOTE:** *Tomorrow. 10:00 AM. Come alone.* (An address is typed below it.)
**ARJUN:** No name. No number. Who sends a letter in 2026?

*The phone vibrates. UNKNOWN NUMBER.*
**OBJECTIVE:** Answer the phone.
**UNKNOWN CALLER:** Tomorrow, don't be late.
**ARJUN:** Who is this?
**UNKNOWN CALLER:** Your life may change.
*Click.*
**ARJUN:** …Hello? Hello?

*Black screen.*
**MISSION 01 COMPLETED — THE ORDINARY LIFE**
*Next: Mission 02 — The Selection*

---

## Flags set in this mission
| Flag | Values | Payoff |
|---|---|---|
| `v1_m01_dinner` | `try` / `late` | M02 ending: Maa's line at dinner changes slightly |
| `v1_m01_claim_first_try` | true / false | M02: Vikram mentions it ("You solved #4471 in under a minute.") |
| `v1_m01_photos_seen` | true | Unlocks an extra line from Arjun about his father in M04 |
