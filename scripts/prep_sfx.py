import subprocess, sys, numpy as np, os
src, dst = sys.argv[1], sys.argv[2]
os.makedirs(dst, exist_ok=True)
SR = 44100
# max length (s) and target peak (dBFS) per sound family
CAP = {'shot': (1.3, -1), 'reload': (1.1, -4), 'empty': (0.35, -6), 'splat': (1.3, -2), 'hit': (0.55, -4),
       'groan': (2.6, -3), 'bite': (1.2, -3), 'glass': (1.8, -3), 'crash': (2.6, -1), 'gift': (2.0, -2),
       'splash': (1.8, -3), 'roar': (3.2, -1), 'bell': (6.0, -3), 'punch': (0.6, -2), 'scream': (1.8, -4)}
for f in sorted(os.listdir(src)):
    name = f[:-4]; fam = name.split('-')[0]
    cap, peak = CAP[fam]
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', os.path.join(src, f), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout
    x = np.frombuffer(raw, np.float32).copy()
    env = np.abs(x); thr = env.max() * 0.03
    i0 = max(0, int(np.argmax(env > thr)) - int(0.004 * SR))  # trim leading silence, keep 4 ms of pre-attack
    x = x[i0:]
    # cut where it stays quiet for good, then cap
    loud = np.where(np.convolve(env[i0:], np.ones(441) / 441, 'same') > env.max() * 0.01)[0]
    end = min(len(x), (loud[-1] + int(0.05 * SR)) if len(loud) else len(x), int(cap * SR))
    x = x[:end]
    fade = min(int((0.03 if fam in ('reload', 'hit', 'empty', 'punch', 'splat') else 0.25) * SR), len(x) // 3); x[-fade:] *= np.linspace(1, 0, fade) ** 2
    x[:32] *= np.linspace(0, 1, 32)
    x *= 10 ** (peak / 20) / (np.abs(x).max() + 1e-9)
    subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '112k', os.path.join(dst, name + '.mp3')], input=x.astype(np.float32).tobytes(), check=True)
    print(f'{name:10s} {len(x)/SR:4.2f}s')
