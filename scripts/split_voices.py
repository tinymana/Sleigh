#!/usr/bin/env python3
"""Cut the ElevenLabs batch takes into one MP3 per line and bleep the swears.

usage: python3 scripts/split_voices.py <folder with santa-story.mp3, santa-barks.mp3, holly.mp3, mary.mp3, anita.mp3>

Each take holds the lines of one VOICE_BATCHES entry (src/game/voices.ts) in order, separated by long
pauses. The longest silences are the cuts. Inside a line, every {beep} was read as a short pause: the
longest pause(s) in that line get a bleep tone laid over them.
"""
import json, re, subprocess, sys
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'assets' / 'voices'
SR = 44100


def batches():
    js = "import { VOICE_BATCHES } from './src/game/voices.ts'; console.log(JSON.stringify(VOICE_BATCHES));"
    r = subprocess.run(['npx', 'tsx', '-e', js], cwd=ROOT, capture_output=True, text=True)
    if r.returncode != 0:
        sys.exit(r.stderr)
    return json.loads(r.stdout)


def load(path):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768


def silences(a, thr_db=-42, min_len=0.12):
    """(start, end) sample ranges quieter than thr_db for at least min_len seconds."""
    hop = 441  # 10 ms
    n = len(a) // hop
    rms = np.sqrt((a[: n * hop].reshape(n, hop) ** 2).mean(axis=1) + 1e-12)
    quiet = 20 * np.log10(rms) < thr_db
    out, start = [], None
    for i, q in enumerate(quiet):
        if q and start is None:
            start = i
        if not q and start is not None:
            if (i - start) * hop >= min_len * SR:
                out.append((start * hop, i * hop))
            start = None
    if start is not None and (n - start) * hop >= min_len * SR:
        out.append((start * hop, n * hop))
    return out


def save(a, path):
    pcm = (np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', str(SR), '-c:a', 'libmp3lame', '-b:a', '96k', str(path)],
                   input=pcm, check=True)


def bleep(n):
    t = np.arange(n) / SR
    env = np.minimum(1, np.minimum(t, t[::-1]) / 0.01)
    return 0.32 * np.sin(2 * np.pi * 1000 * t) * env


def split(path, b):
    a = load(path)
    lines = b['lines']
    sil = [s for s in silences(a) if s[0] > 0 and s[1] < len(a)]
    cuts = sorted(sorted(sil, key=lambda s: s[1] - s[0], reverse=True)[: len(lines) - 1])
    if len(cuts) != len(lines) - 1:
        sys.exit(f"{b['id']}: found {len(cuts) + 1} lines, expected {len(lines)}")
    bounds = [0] + [(s + e) // 2 for s, e in cuts] + [len(a)]
    for i, text in enumerate(lines):
        seg = a[bounds[i]: bounds[i + 1]].copy()
        loud = np.nonzero(np.abs(seg) > 10 ** (-40 / 20))[0]
        seg = seg[max(0, loud[0] - 400): loud[-1] + 2000]
        beeps = text.count('{beep}')
        if beeps:
            # Each {beep} was read as a short pause. Pick, for every swear, the pause nearest to where
            # the swear sits in the text (sentence pauses are often longer, so "longest" misleads).
            spoken = text.replace('{beep}', '#####')
            want = [m.start() / len(spoken) for m in re.finditer('#####', spoken)]
            cands = [s for s in silences(seg, -38, 0.06) if s[0] > 0 and s[1] < len(seg)]
            cands.append((len(seg), len(seg)))  # swear at the very end: room after the last word
            gaps = []
            for w in want:
                best = min((c for c in cands if c not in gaps), key=lambda c: abs((c[0] + c[1]) / 2 / len(seg) - w))
                gaps.append(best)
            for s, e in sorted(gaps, reverse=True):
                n = max(e - s, int(0.42 * SR))
                seg = np.concatenate([seg[:s], np.zeros(n, np.float32), seg[e:]])
                seg[s: s + n] += bleep(n)
        name = f"{b['id']}-{i + 1:02d}.mp3"
        save(seg, OUT / name)
        print(f"{name}  {len(seg) / SR:4.1f}s  {text}")


def main():
    src = Path(sys.argv[1])
    OUT.mkdir(parents=True, exist_ok=True)
    for b in batches():
        f = next((p for p in src.iterdir() if p.stem.lower().startswith(b['id'])), None)
        if not f:
            print(f"skip {b['id']}: no file")
            continue
        split(f, b)


if __name__ == '__main__':
    main()
