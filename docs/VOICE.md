# Voice & Subtitles

## How it works now (prototype)
- Every dialogue line has an English `text` and a Hindi `hi` (Devanagari) version, in `src/data/dialogue/`.
- With **Hindi voice ON** (default), the `hi` line is spoken with the browser's built-in text-to-speech (`src/core/Voice.ts`), and the dialogue moves on by itself when the line ends. Space, Enter or E skips ahead.
- **Subtitles** (default OFF) cycle **OFF → हिन्दी → English**. Choices are always shown as text, because the player has to read them.
- **Keys:** `V` toggles voice and `T` cycles subtitles, on the title screen and in game. Settings are remembered.
- If the browser has **no Hindi voice**, the game automatically shows Hindi subtitles instead.
- Each character has a voice profile (male or female voice, pitch and speed) in `src/core/Voice.ts`.

## Which browser sounds best
| Browser | Hindi voices | Quality |
|---|---|---|
| **Microsoft Edge** (Windows/Mac) | Madhur (male), Swara (female), natural online voices | **Best free option** |
| Google Chrome | "Google हिन्दी" (female only) | OK; male characters are pitched down |
| Safari / macOS | Lekha (female) | OK |
| Firefox | Uses the OS voices; often none | Falls back to subtitles |

## Upgrade path: real character voices (decision needed)
Browser speech is a placeholder. All characters share one or two voices, and the emotion is flat. For a cinematic game, each line should be a **recorded audio file**:

`public/assets/audio/voice/v1/m01/<line-id>.mp3`

Options, from fastest to best:
1. **AI Hindi voices** (generated once, saved as files): ElevenLabs (multilingual, expressive), Sarvam AI "Bulbul" (Indian, Hindi-native), Google Cloud TTS or Azure Neural (hi-IN). This needs an account and API key, and a small cost per character.
2. **Voice actors:** best quality and emotion. Record from the screenplay, one file per line.

The game then plays the file when one exists, and falls back to browser speech when it doesn't. Lines need stable IDs before that step.

## Rules
- Hindi lines are written as natural Delhi Hindi (Hinglish words in Devanagari where people actually say them: ऑफ़िस, ट्रैफ़िक, वीआईपी).
- Stage directions stay in English text only, in (parentheses). They are never spoken.
- Every new line must have both `text` and `hi`.
