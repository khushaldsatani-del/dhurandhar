# Voice & Subtitles

> **Two voice tracks:** Hindi (`hi`) and English (`text`), chosen with `L` / the title menu. English subtitles are on by default (`T`).

## How it works now
- The game is **spoken in Hindi**, with **English subtitles** (on by default; `T` turns them off). `V` turns the voice off.
- Every dialogue line in `src/data/dialogue/` has English `text` (subtitle) and Hindi `hi` (spoken).
- Each spoken line has an **audio file**: `public/assets/audio/voice/hi/<lineId>.mp3`.
  - `lineId` is a hash of speaker plus Hindi text (`src/core/lineId.ts`). If a line changes, it gets a new ID and needs new audio.
  - `src/data/voice/manifest.json` lists every file and its length.
- If a line has no file, the game falls back to the browser's own Hindi text-to-speech, and failing that, shows the subtitle only.

## English track (Indian accent)
English lines are generated with Piper `en_US-l2arctic-medium`, using its **Hindi-speaking** speakers: RRBI (Arjun, narrator, caller), ASI (Hamza, stranger, chaiwala), SVBI (Maa), TNI (TV anchor, women passers-by). Licence: CC BY-NC 4.0, so non-commercial and prototype only.

## Current Hindi voices: PROTOTYPE ONLY
Generated offline with **Piper** neural TTS (Hindi models from `rhasspy/piper-voices`):

| Character | Model | Treatment |
|---|---|---|
| Arjun | rohan (male) | natural |
| Arjun (thinking) | rohan | slower, softer |
| Hamza | pratham (male) | faster, slightly higher |
| Maa (Anita) | priyamvada (female) | slightly slower and lower |
| TV anchor | priyamvada | faster |
| Stranger | pratham | slower, deeper |
| Unknown caller | pratham | much slower and deeper |
| Narrator (V.O.) | pratham | slow, deep |
| Chaiwala / passers-by | rohan / pratham / priyamvada | varied |

**⚠ Licence:** the pratham and priyamvada models are trained on CC BY-NC-SA 4.0 data, and rohan on IIT Madras IndicTTS data (research/non-commercial licence). **These voices may not be used in a commercial release.** Replace them before selling or publishing the game.

## Regenerating
```bash
pip install piper-tts                # once, also needs ffmpeg
npm run voice:export                 # collect lines -> tools/voice/lines.json
python3 tools/voice/generate.py --models /path/to/piper-models
```
The models folder needs `pratham.onnx`, `priyamvada.onnx`, `rohan.onnx` and `l2arctic.onnx`, each with its `.onnx.json`. Only new or changed lines are generated. Casting (voice, speed, pitch) is the `CAST` table in `tools/voice/generate.py`.

## Upgrading to production voices
Same file layout, so the game code doesn't change. Only the generator does.
1. **AI voices with a commercial licence:** ElevenLabs (expressive, multilingual) or Sarvam AI Bulbul (Hindi-native). Needs an account and API key.
2. **Voice actors:** record each line from the screenplay. `tools/voice/lines.json` is the recording sheet: one ID per line, who says it and the Hindi text. Save each take as `<id>.mp3`.

## Rules
- Write Hindi as natural Delhi speech, with Hinglish words in Devanagari where people actually say them (ऑफ़िस, ट्रैफ़िक).
- Stage directions stay in English `text`, in (parentheses). They are never spoken.
- Every new line needs both `text` and `hi`. Run the generator after any dialogue change.
