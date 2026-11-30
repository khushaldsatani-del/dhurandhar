#!/usr/bin/env python3
"""
Generate one Hindi audio file per spoken line with Piper (offline neural TTS).

  npm run voice:export                                   # writes tools/voice/lines.json
  python3 tools/voice/generate.py --models <dir>         # writes public/assets/audio/voice/hi/*.mp3
                                                         #    and src/data/voice/manifest.json
Needs: `pip install piper-tts`, ffmpeg, and the Piper Hindi models in <dir>:
  pratham.onnx(.json), priyamvada.onnx(.json), rohan.onnx(.json)
  from https://huggingface.co/rhasspy/piper-voices (hi/hi_IN/...).
Existing files are kept (content-hashed names), stale ones are removed.
PROTOTYPE ONLY: these voice models are licensed for non-commercial use (see docs/VOICE.md).
"""
import argparse, json, os, shutil, subprocess, sys, tempfile, wave

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LINES = os.path.join(ROOT, 'tools', 'voice', 'lines.json')
OUT_DIR = os.path.join(ROOT, 'public', 'assets', 'audio', 'voice', 'hi')
MANIFEST = os.path.join(ROOT, 'src', 'data', 'voice', 'manifest.json')

# Casting: model, length_scale (>1 slower), pitch factor (<1 deeper), volume
CAST = {
    'arjun':        ('rohan',      1.00, 1.00, 1.0),
    'arjunThought': ('rohan',      1.06, 0.97, 0.8),
    'kabir':        ('pratham',    0.88, 1.10, 1.0),
    'anita':        ('priyamvada', 1.05, 0.95, 1.0),
    'tv':           ('priyamvada', 0.90, 1.03, 0.9),
    'stranger':     ('pratham',    1.15, 0.88, 1.0),
    'caller':       ('pratham',    1.25, 0.80, 1.0),
    'chaiwala':     ('rohan',      0.90, 1.10, 1.0),
    'passerby':     ('pratham',    0.85, 1.05, 1.0),
    'passerbyF':    ('priyamvada', 0.85, 1.08, 1.0),
    'vo':           ('pratham',    1.15, 0.92, 1.0),
    'note':         ('rohan',      1.10, 0.95, 0.9),
}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument('--models', required=True, help='folder with pratham/priyamvada/rohan .onnx files')
    ap.add_argument('--piper', default=shutil.which('piper') or 'piper')
    ap.add_argument('--force', action='store_true', help='regenerate everything')
    a = ap.parse_args()

    lines = json.load(open(LINES, encoding='utf-8'))
    os.makedirs(OUT_DIR, exist_ok=True)
    os.makedirs(os.path.dirname(MANIFEST), exist_ok=True)
    manifest = {}
    made = 0
    for ln in lines:
        out = os.path.join(OUT_DIR, f"{ln['id']}.mp3")
        if os.path.exists(out) and not a.force:
            manifest[ln['id']] = duration_ms(out)
            continue
        model, length, pitch, vol = CAST.get(ln['who'], CAST['arjun'])
        with tempfile.TemporaryDirectory() as tmp:
            wav = os.path.join(tmp, 'a.wav')
            subprocess.run(
                [a.piper, '-m', os.path.join(a.models, f'{model}.onnx'), '-f', wav, '--length-scale', str(length), '--sentence-silence', '0.15'],
                input=ln['hi'].encode('utf-8'), check=True, capture_output=True,
            )
            sr = wave.open(wav).getframerate()
            # pitch shift that keeps tempo: resample then time-stretch back
            af = f'asetrate={int(sr * pitch)},aresample={sr},atempo={1 / pitch:.4f},volume={vol},afade=t=in:d=0.02'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', af, '-ac', '1', '-b:a', '64k', out], check=True)
        manifest[ln['id']] = duration_ms(out)
        made += 1
        print(f"  {ln['who']:<12} {ln['id']}  {ln['hi'][:50]}")

    keep = {f"{i}.mp3" for i in manifest}
    for f in os.listdir(OUT_DIR):
        if f.endswith('.mp3') and f not in keep:
            os.remove(os.path.join(OUT_DIR, f))
    json.dump(manifest, open(MANIFEST, 'w'), indent=0, sort_keys=True)
    print(f'{made} generated, {len(manifest)} total')


def duration_ms(path: str) -> int:
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    return int(float(r.stdout.strip() or 0) * 1000)


if __name__ == '__main__':
    sys.exit(main())
