# Voice & Subtitles

> **Two voice tracks:** Hindi (`hi`) and English (`text`), chosen with `L` / the title menu. English subtitles are on by default (`T`).

## How it works now
- The game is **spoken in Hindi**, with **English subtitles** (on by default; `T` turns them off). `V` turns the voice off.
- Every dialogue line in `src/data/dialogue/` has English `text` (subtitle) and Hindi `hi` (spoken).
- Each spoken line has an **audio file**: `public/assets/audio/voice/hi/<lineId>.mp3`.
  - `lineId` is a hash of speaker plus Hindi text (`src/core/lineId.ts`). If a line changes, it gets a new ID and needs new audio.
  - `src/data/voice/manifest.json` lists every file and its length.
- If a line has no file, the game falls back to the browser's own Hindi text-to-speech, and failing that, shows the subtitle only.

## Current voices: Kokoro-82M (Apache-2.0)
Both tracks are generated offline with **Kokoro-82M** (`hexgrad/Kokoro-82M`), which sounds far more natural than the old Piper voices and is **Apache-2.0**, so it is allowed in a commercial release. Kokoro has four Hindi voices; each character gets one plus its own pace and pitch:

| Character | Voice | Treatment |
|---|---|---|
| Arjun | hm_omega (male) | natural |
| Arjun (thinking) | hm_omega | slower, softer |
| Hamza | hm_psi (male) | faster, slightly higher |
| Maa (Anita) | hf_alpha (female) | slower, slightly lower |
| TV anchor / women passers-by | hf_beta (female) | faster |
| Stranger | hm_omega | slow, deep |
| Unknown caller | hm_psi | very slow, deep |
| Chaiwala / snatcher / passers-by | hm_psi / hm_omega | varied |
| Aunty | hf_alpha | fast, higher |
| Narrator (V.O.) | hm_omega | slow, deep |

The English track uses the same Indian voices reading the English lines. Stage directions in brackets are not spoken.

Still synthetic: for film-quality acting, record real voice actors (or use a paid service such as ElevenLabs) and drop the files in with the same `<lineId>.mp3` names.

## Regenerating
```bash
npm run voice:export                                   # collect lines -> tools/voice/lines.json
pip install "kokoro>=0.9.4" soundfile "misaki[en]"     # Python 3.10-3.12, also needs ffmpeg
HF_HUB_DISABLE_XET=1 python3 tools/voice/generate-kokoro.py          # only new/changed lines
HF_HUB_DISABLE_XET=1 python3 tools/voice/generate-kokoro.py --force  # everything
```
Casting (voice, speed, pitch) is the `CAST` table in `tools/voice/generate-kokoro.py`. The old Piper script (`tools/voice/generate.py`) is kept for reference; its voices were non-commercial.

## Upgrading to production voices
Same file layout, so the game code doesn't change. Only the generator does.
1. **AI voices with a commercial licence:** ElevenLabs (expressive, multilingual) or Sarvam AI Bulbul (Hindi-native). Needs an account and API key.
2. **Voice actors:** record each line from the screenplay. `tools/voice/lines.json` is the recording sheet: one ID per line, who says it and the Hindi text. Save each take as `<id>.mp3`.

## Rules
- Write Hindi as natural Delhi speech, with Hinglish words in Devanagari where people actually say them (ऑफ़िस, ट्रैफ़िक).
- Stage directions stay in English `text`, in (parentheses). They are never spoken.
- Every new line needs both `text` and `hi`. Run the generator after any dialogue change.
