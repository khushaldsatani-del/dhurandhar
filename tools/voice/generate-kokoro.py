#!/usr/bin/env python3
"""
Generate one audio file per spoken line, for both voice tracks (Hindi + English), with Kokoro-82M
(hexgrad/Kokoro-82M, Apache-2.0: usable commercially, unlike the old Piper Hindi voices).

  npm run voice:export
  pip install "kokoro>=0.9.4" soundfile "misaki[en]"   (Python 3.10–3.12)
  HF_HUB_DISABLE_XET=1 python3 tools/voice/generate-kokoro.py [--force]

Writes public/assets/audio/voice/<lang>/<id>.mp3 and src/data/voice/manifest.json.
Each character gets one of Kokoro's Hindi voices plus its own pace and pitch, so the
cast sounds distinct. The English track uses the same Indian voices on English text.
"""
import argparse, json, os, re, subprocess, sys, tempfile

import soundfile as sf
import numpy as np
import torch
from kokoro import KPipeline

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LINES = os.path.join(ROOT, 'tools', 'voice', 'lines.json')
OUT = os.path.join(ROOT, 'public', 'assets', 'audio', 'voice')
MANIFEST = os.path.join(ROOT, 'src', 'data', 'voice', 'manifest.json')
SR = 24000

# who → (voice, speed >1 faster, pitch factor <1 deeper, volume)
CAST = {
    'arjun':        ('hm_omega', 1.00, 1.00, 1.0),
    'arjunThought': ('hm_omega', 0.94, 0.98, 0.85),
    'hamza':        ('hm_psi',   1.08, 1.04, 1.0),
    'anita':        ('hf_alpha', 0.94, 0.96, 1.0),
    'tv':           ('hf_beta',  1.06, 1.00, 0.9),
    'stranger':     ('hm_omega', 0.86, 0.87, 1.0),
    'caller':       ('hm_psi',   0.82, 0.80, 1.0),
    'chaiwala':     ('hm_psi',   1.00, 0.92, 1.0),
    'passerby':     ('hm_omega', 1.10, 1.07, 1.0),
    'passerbyF':    ('hf_beta',  1.10, 1.03, 1.0),
    'aunty':        ('hf_alpha', 1.12, 1.07, 1.0),
    'snatcher':     ('hm_psi',   1.16, 1.10, 1.0),
    'vo':           ('hm_omega', 0.90, 0.92, 1.0),
}


def clean(text: str) -> str:
    """Drop stage directions in brackets and UI hints; Kokoro should only read dialogue."""
    t = re.sub(r'\([^)]*\)', ' ', text)
    t = t.replace('…', ', ').replace('—', ', ')
    return re.sub(r'\s+', ' ', t).strip(' ,')


def duration_ms(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    return int(float(r.stdout.strip() or 0) * 1000)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    torch.set_num_threads(os.cpu_count() or 4)
    lines = json.load(open(LINES, encoding='utf-8'))
    pipes = {'hi': KPipeline(lang_code='h'), 'en': KPipeline(lang_code='a')}
    manifest = {'hi': {}, 'en': {}}
    made = 0
    for ln in lines:
        lang = ln['lang']
        d = os.path.join(OUT, lang)
        os.makedirs(d, exist_ok=True)
        out = os.path.join(d, f"{ln['id']}.mp3")
        if os.path.exists(out) and not a.force:
            manifest[lang][ln['id']] = duration_ms(out)
            continue
        text = clean(ln['say'])
        if not text:
            continue
        voice, speed, pitch, vol = CAST.get(ln['who'], CAST['arjun'])
        chunks = [aud.numpy() for _, _, aud in pipes[lang](text, voice=voice, speed=speed) if aud is not None]
        if not chunks:
            print('  (no audio)', ln['id'], text)
            continue
        gap = np.zeros(int(SR * 0.12), dtype=np.float32)
        audio = np.concatenate([np.concatenate([c, gap]) for c in chunks])
        with tempfile.TemporaryDirectory() as tmp:
            wav = os.path.join(tmp, 'a.wav')
            sf.write(wav, audio, SR)
            af = f'asetrate={int(SR * pitch)},aresample={SR},atempo={1 / pitch:.4f},volume={vol},afade=t=in:d=0.02,silenceremove=start_periods=1:start_threshold=-45dB'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', af, '-ac', '1', '-b:a', '64k', out], check=True)
        manifest[lang][ln['id']] = duration_ms(out)
        made += 1
        print(f"  {lang} {ln['who']:<12} {ln['id']}  {text[:56]}", flush=True)
    for lang in ('hi', 'en'):
        d = os.path.join(OUT, lang)
        if not os.path.isdir(d):
            continue
        keep = {f'{i}.mp3' for i in manifest[lang]}
        for f in os.listdir(d):
            if f.endswith('.mp3') and f not in keep:
                os.remove(os.path.join(d, f))
    json.dump(manifest, open(MANIFEST, 'w'), indent=0, sort_keys=True)
    print(f"{made} generated · hi {len(manifest['hi'])} · en {len(manifest['en'])}")


if __name__ == '__main__':
    sys.exit(main())
