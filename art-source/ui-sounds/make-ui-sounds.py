#!/usr/bin/env python3
"""Makes the small synthesized UI / game-moment sounds (no samples) and writes them to sfx/ui/*.flac.
Run from the repo root:  python3 art-source/ui-sounds/make-ui-sounds.py
Needs numpy, scipy and ffmpeg. Every sound is mono, 44.1 kHz and peaks at about -3 dB; the game sets the real volume (SFX_VOLUME).
Each sound has its own random seed (derived from its name), so editing one never changes another."""
import numpy as np, subprocess, os, tempfile, zlib
from scipy.signal import butter, lfilter
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(1)
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "sfx", "ui")
os.makedirs(OUT, exist_ok=True)

def T(sec): return np.arange(int(SR * sec)) / SR
def lp(x, f, o=2): b, a = butter(o, f / (SR / 2), "low"); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR / 2), "high"); return lfilter(b, a, x)
def bp(x, lo, hi, o=2): b, a = butter(o, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)
def noise(n): return rng.standard_normal(n)
def place(buf, snd, at):
    i = int(at * SR); n = min(len(snd), len(buf) - i)
    if n > 0: buf[i:i + n] += snd[:n]
def bell(freq, dur, decay, amp=1.0, partials=((1, 1.0), (2.76, 0.5), (5.4, 0.25), (8.93, 0.12))):
    t = T(dur); x = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t / (decay / (1 + 0.6 * i))) for i, (r, a) in enumerate(partials))
    return amp * x * np.minimum(1, t / 0.001)
def ping(freq, dur, decay, amp=1.0):
    t = T(dur); return amp * np.sin(2 * np.pi * freq * t) * np.exp(-t / decay) * np.minimum(1, t / 0.002)
def tick(dur, f_lo, f_hi, decay):
    t = T(dur); return bp(noise(len(t)), f_lo, f_hi) * np.exp(-t / decay)
def glide(f0, f1, dur, curve=6.0):  # a sine whose pitch glides from f0 to f1
    t = T(dur); f = f1 + (f0 - f1) * np.exp(-curve * t / dur); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def thump(f_hi, f_lo, dur, decay):
    t = T(dur); return np.sin(2 * np.pi * np.cumsum(f_lo + (f_hi - f_lo) * np.exp(-t / 0.03)) / SR) * np.exp(-t / decay)
def fades(x, a=0.004, r=0.02):
    x = x.copy(); na, nr = int(a * SR), int(r * SR); x[:na] *= np.linspace(0, 1, na); x[-nr:] *= np.linspace(1, 0, nr); return x
def start(name):  # every sound draws from its own random stream
    global rng; rng = np.random.default_rng(zlib.crc32(name.encode()))
def save(name, x, peak=0.7):
    x = fades(x); x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, name + ".wav"); wavfile.write(w, SR, (x * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-ac", "1", os.path.join(OUT, name + ".flac")], check=True)
    print(name, round(len(x) / SR, 2), "s")

# ---- varied versions of overloaded sounds ----------------------------------------------------------------------------------
# turn: "it is your turn" in High Stakes: two soft bell notes (the power-up sound used to do this job)
start("turn"); x = np.zeros(int(0.9 * SR))
place(x, bell(659.3, 0.8, 0.35, 0.8, ((1, 1), (2, 0.3), (3, 0.1))), 0.0); place(x, bell(880, 0.8, 0.4, 0.9, ((1, 1), (2, 0.3), (3, 0.1))), 0.17)
save("turn", x)

# fold: a card tossed face-down: a short soft whoosh and a light slap
start("fold"); t = T(0.3); n = len(t)
x = lp(bp(noise(n), 500, 4000), 3500) * np.sin(np.pi * np.clip(t / 0.16, 0, 1)) ** 1.5 * (t < 0.16) * 0.6
place(x, lp(tick(0.08, 700, 3000, 0.02), 3200) * 1.0, 0.15); place(x, thump(260, 130, 0.12, 0.035) * 0.5, 0.15)
save("fold", x)
