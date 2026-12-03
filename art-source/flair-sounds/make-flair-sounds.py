#!/usr/bin/env python3
"""Makes the winner-flair sound effects (synthesized, no samples) and writes them to sfx/flair/*.flac.
Run from the repo root:  python3 art-source/flair-sounds/make-flair-sounds.py
Needs numpy, scipy and ffmpeg. Every sound is mono, 44.1 kHz and peaks at about -3 dB; the game sets the real volume (SFX_VOLUME)."""
import numpy as np, subprocess, os, tempfile
from scipy.signal import butter, lfilter
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(7)
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "sfx", "flair")
os.makedirs(OUT, exist_ok=True)

def T(sec): return np.arange(int(SR * sec)) / SR
def lp(x, f, o=2): b, a = butter(o, f / (SR / 2), "low"); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR / 2), "high"); return lfilter(b, a, x)
def bp(x, lo, hi, o=2): b, a = butter(o, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)
def noise(n): return rng.standard_normal(n)
def sine_glide(f0, f1, t, curve=8.0):  # frequency glides from f0 to f1 (exponential feel)
    f = f1 + (f0 - f1) * np.exp(-curve * t / t[-1]); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def ping(freq, dur, decay, amp=1.0):
    t = T(dur); return amp * np.sin(2 * np.pi * freq * t) * np.exp(-t / decay) * np.minimum(1, t / 0.002)
def place(buf, snd, at):
    i = int(at * SR); n = min(len(snd), len(buf) - i)
    if n > 0: buf[i:i + n] += snd[:n]
def fades(x, a=0.004, r=0.02):
    x = x.copy(); na, nr = int(a * SR), int(r * SR); x[:na] *= np.linspace(0, 1, na); x[-nr:] *= np.linspace(1, 0, nr); return x
def save(name, x, peak=0.7):
    x = fades(x); x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, name + ".wav"); wavfile.write(w, SR, (x * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-ac", "1", os.path.join(OUT, name + ".flac")], check=True)
    print(name, round(len(x) / SR, 2), "s")

# --- boing: a rubber ball hitting the floor: a thump that glides down, with a springy wobble ---------------------------------
t = T(0.5)
f = 170 + 260 * np.exp(-t / 0.045)
vib = 1 + 0.07 * np.sin(2 * np.pi * 24 * t) * np.exp(-t / 0.18)
ph = 2 * np.pi * np.cumsum(f * vib) / SR
body = (np.sin(ph) + 0.45 * np.sin(2.3 * ph + 0.6) * np.exp(-t / 0.05)) * np.exp(-t / 0.11)
click = lp(noise(len(t)), 2500) * np.exp(-t / 0.004) * 0.5
save("boing", body + click)

# --- fire: a roaring breath of flame, with crackles -----------------------------------------------------------------------
t = T(1.0); n = len(t)
rumble = lp(noise(n), 900, 3) * 1.4 + bp(noise(n), 900, 3500) * 0.5
env = np.minimum(1, t / 0.12) * np.minimum(1, (1.0 - t) / 0.4) ** 1.2
flutter = 0.75 + 0.25 * lp(noise(n), 18, 1) / (np.std(lp(noise(n), 18, 1)) + 1e-9) * 0.5
crack = np.zeros(n)
for at in rng.uniform(0.05, 0.9, 26):
    i = int(at * SR); k = int(0.004 * SR); crack[i:i + k] += rng.standard_normal(k) * rng.uniform(0.4, 1.0) * np.hanning(k)
crack = hp(crack, 1500)
save("fire", rumble * env * flutter + crack * env * 1.6)

# --- ice: a breath of cold air and a handful of glassy sparkles -----------------------------------------------------------
t = T(1.1); n = len(t); x = np.zeros(n)
air = hp(bp(noise(n), 2500, 9000), 2000) * np.sin(np.pi * np.clip(t / 1.0, 0, 1)) ** 1.5 * 0.15
x += air
for at in np.sort(rng.uniform(0.02, 0.8, 9)):
    place(x, ping(rng.choice([2093, 2637, 3136, 3951, 4699]), 0.4, rng.uniform(0.08, 0.2), rng.uniform(0.5, 1.0)), at)
save("ice", x)

# --- ufo: a descending whoosh, then a low humming glow that swells and fades ----------------------------------------------
t = T(2.4); n = len(t); x = np.zeros(n)
sw = T(0.8); down = lp(sine_glide(1500, 190, sw, 4.0) + 0.5 * np.sign(sine_glide(1500, 190, sw, 4.0)) * 0.3, 2600) * np.sin(np.pi * sw / 0.8) ** 0.7 * 0.55
place(x, down, 0.0)
hum = (np.sin(2 * np.pi * 140 * t) + np.sin(2 * np.pi * 143 * t) + 0.5 * np.sin(2 * np.pi * 280 * t + 0.5) + 0.25 * np.sin(2 * np.pi * 420 * t)) * (0.8 + 0.2 * np.sin(2 * np.pi * 5.5 * t))
hum *= np.minimum(1, np.maximum(0, (t - 0.3) / 0.7)) * np.minimum(1, (2.4 - t) / 0.7)
x += hum * 0.45
save("ufo", x)

# --- lift: a rising warbling zap, as an alien is pulled up the beam -------------------------------------------------------
t = T(0.75); f = 220 + 1500 * (t / 0.75) ** 1.6
w = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.08 * np.sin(2 * np.pi * 32 * t))) / SR)
w = (w + 0.4 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR)) * np.sin(np.pi * np.clip(t / 0.75, 0, 1)) ** 0.5
save("lift", w + 0.0)

# --- disco: three bars of a four-on-the-floor beat at 128 bpm (kick, claps, hats, a bass line and sparkles) ----------------
bpm = 128; beat = 60 / bpm; bars = 3; total = beat * 4 * bars; n = int(total * SR) + int(0.4 * SR); x = np.zeros(n)
kt = T(0.3); kick = np.sin(2 * np.pi * np.cumsum(55 + 110 * np.exp(-kt / 0.035)) / SR) * np.exp(-kt / 0.1) + 0.3 * lp(noise(len(kt)), 600) * np.exp(-kt / 0.008)
ht = T(0.06); hat = hp(noise(len(ht)), 7000) * np.exp(-ht / 0.014)
oh = hp(noise(len(T(0.14))), 6500) * np.exp(-T(0.14) / 0.05)
ct = T(0.2); clap = sum(bp(noise(len(ct)), 1100, 2600) * np.exp(-np.clip(ct - d, 0, None) / 0.03) * (ct >= d) for d in (0, 0.012, 0.024))
bass_notes = [55.0, 55.0, 65.41, 49.0]  # A1 A1 C2 G1
for b in range(bars * 4):
    at = b * beat; place(x, kick * 1.0, at)
    if b % 2 == 1: place(x, clap * 0.55, at)
    place(x, oh * 0.55, at + beat / 2)
    place(x, hat * 0.35, at + beat / 4); place(x, hat * 0.35, at + 3 * beat / 4)
    f0 = bass_notes[(b // 1) % 4] * 2
    bt_ = T(beat / 2 * 0.9); saw = 2 * ((f0 * bt_) % 1) - 1; place(x, lp(saw, 420) * np.exp(-bt_ / 0.14) * 0.55, at + beat / 2)
arp = [659.3, 880.0, 1046.5, 1318.5]
for s in range(bars * 8):
    place(x, ping(arp[(s * 3) % 4], 0.3, 0.09, 0.22), s * beat / 2 + beat / 4)
x *= np.minimum(1, T(len(x) / SR) / 0.4)  # eases in
save("disco", x[: int(total * SR) + int(0.3 * SR)], 0.8)

# --- pop: a bubbly pop, as a potion bottle bursts --------------------------------------------------------------------------
t = T(0.3); x = np.zeros(len(t))
g = T(0.07); pop = np.sin(2 * np.pi * np.cumsum(500 + 1000 * (g / 0.07) ** 0.8) / SR) * np.exp(-g / 0.03)
place(x, pop, 0.0); place(x, lp(noise(int(0.02 * SR)), 5000) * np.hanning(int(0.02 * SR)) * 0.6, 0.0)
place(x, ping(2400, 0.25, 0.07, 0.35), 0.01); place(x, ping(3600, 0.2, 0.05, 0.2), 0.025)
save("pop", x)

# --- sparkle: a rising shimmer of tiny bells, as the wand sweeps ----------------------------------------------------------
t = T(1.3); x = np.zeros(len(t))
for i, at in enumerate(np.sort(rng.uniform(0, 0.95, 16))):
    f = 1200 * (4200 / 1200) ** (at / 0.95) * rng.uniform(0.97, 1.03)
    place(x, ping(f, 0.4, 0.12, 0.9 - 0.4 * at), at)
save("sparkle", x)

# --- swish: a quick bright whoosh, as a shooting star streaks past ---------------------------------------------------------
t = T(0.4); n = len(t); sw = np.zeros(n)
sweep = 1800 + 5500 * (t / 0.4) ** 0.8
chunk = bp(noise(n), 1500, 9000, 2)
mod = np.sin(2 * np.pi * np.cumsum(sweep) / SR)  # tonal swish riding on the noise
sw = (chunk * 0.7 + mod * 0.25) * np.sin(np.pi * np.clip(t / 0.4, 0, 1)) ** 1.5
place(sw, ping(3300, 0.2, 0.05, 0.3), 0.0)
save("swish", sw)
