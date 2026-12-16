#!/usr/bin/env python3
"""
Generate one audio file per spoken line, for both voice tracks (Hindi + English), with Piper TTS.

  npm run voice:export
  python3 tools/voice/generate.py --models <dir> [--piper <path-to-piper>]

<dir> must contain:  pratham.onnx, priyamvada.onnx, rohan.onnx  (Hindi, rhasspy/piper-voices hi/hi_IN/...)
                     l2arctic.onnx (+ .json)                    (English with Indian speakers, en/en_US/l2arctic)
Writes public/assets/audio/voice/<lang>/<id>.mp3 and src/data/voice/manifest.json.
PROTOTYPE ONLY: these models are licensed for non-commercial use (see docs/VOICE.md).
"""
import argparse, json, os, shutil, subprocess, sys, tempfile, wave

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LINES = os.path.join(ROOT, 'tools', 'voice', 'lines.json')
OUT = os.path.join(ROOT, 'public', 'assets', 'audio', 'voice')
MANIFEST = os.path.join(ROOT, 'src', 'data', 'voice', 'manifest.json')

# (model, speaker id or None, length_scale >1 slower, pitch factor <1 deeper, volume)
L2 = {'ASI': 10, 'RRBI': 19, 'SVBI': 2, 'TNI': 9}
CAST = {
    'hi': {
        'arjun':        ('rohan', None, 1.00, 1.00, 1.0),
        'arjunThought': ('rohan', None, 1.06, 0.97, 0.8),
        'hamza':        ('pratham', None, 0.88, 1.10, 1.0),
        'anita':        ('priyamvada', None, 1.05, 0.95, 1.0),
        'tv':           ('priyamvada', None, 0.90, 1.03, 0.9),
        'stranger':     ('pratham', None, 1.15, 0.88, 1.0),
        'caller':       ('pratham', None, 1.25, 0.80, 1.0),
        'chaiwala':     ('rohan', None, 0.90, 1.10, 1.0),
        'passerby':     ('pratham', None, 0.85, 1.05, 1.0),
        'passerbyF':    ('priyamvada', None, 0.85, 1.08, 1.0),
        'aunty':        ('priyamvada', None, 0.80, 1.12, 1.0),
        'snatcher':     ('rohan', None, 0.82, 1.15, 1.0),
        'vo':           ('pratham', None, 1.15, 0.92, 1.0),
    },
    'en': {
        'arjun':        ('l2arctic', L2['RRBI'], 1.00, 1.00, 1.0),
        'arjunThought': ('l2arctic', L2['RRBI'], 1.05, 0.97, 0.8),
        'hamza':        ('l2arctic', L2['ASI'], 0.90, 1.08, 1.0),
        'anita':        ('l2arctic', L2['SVBI'], 1.05, 0.95, 1.0),
        'tv':           ('l2arctic', L2['TNI'], 0.92, 1.02, 0.9),
        'stranger':     ('l2arctic', L2['ASI'], 1.15, 0.86, 1.0),
        'caller':       ('l2arctic', L2['RRBI'], 1.25, 0.78, 1.0),
        'chaiwala':     ('l2arctic', L2['ASI'], 0.95, 1.10, 1.0),
        'passerby':     ('l2arctic', L2['RRBI'], 0.88, 1.06, 1.0),
        'passerbyF':    ('l2arctic', L2['TNI'], 0.88, 1.06, 1.0),
        'aunty':        ('l2arctic', L2['SVBI'], 0.82, 1.10, 1.0),
        'snatcher':     ('l2arctic', L2['ASI'], 0.85, 1.14, 1.0),
        'vo':           ('l2arctic', L2['RRBI'], 1.12, 0.90, 1.0),
    },
}


def duration_ms(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    return int(float(r.stdout.strip() or 0) * 1000)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--models', required=True)
    ap.add_argument('--piper', default=shutil.which('piper') or 'piper')
    ap.add_argument('--force', action='store_true')
    a = ap.parse_args()
    lines = json.load(open(LINES, encoding='utf-8'))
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
        model, spk, length, pitch, vol = CAST[lang].get(ln['who'], CAST[lang]['arjun'])
        with tempfile.TemporaryDirectory() as tmp:
            wav = os.path.join(tmp, 'a.wav')
            cmd = [a.piper, '-m', os.path.join(a.models, f'{model}.onnx'), '-f', wav, '--length-scale', str(length), '--sentence-silence', '0.15']
            if spk is not None:
                cmd += ['-s', str(spk)]
            subprocess.run(cmd, input=ln['say'].encode('utf-8'), check=True, capture_output=True)
            sr = wave.open(wav).getframerate()
            af = f'asetrate={int(sr * pitch)},aresample={sr},atempo={1 / pitch:.4f},volume={vol},afade=t=in:d=0.02'
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af', af, '-ac', '1', '-b:a', '64k', out], check=True)
        manifest[lang][ln['id']] = duration_ms(out)
        made += 1
        print(f"  {lang} {ln['who']:<12} {ln['id']}  {ln['say'][:56]}")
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
