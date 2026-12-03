#!/usr/bin/env python3
"""Makes the winner-flair sound effects (synthesized, no samples) and writes them to sfx/flair/*.flac.
Run from the repo root:  python3 art-source/flair-sounds/make-flair-sounds.py
Needs numpy, scipy and ffmpeg. Note: from the second set on every sound has its own random seed (so editing one never changes the others); the sounds approved before that change (applause, blaze, blossom, blub, bubbles, coinshower, firework, gems, origami, paws, popper, rattle, rustle, skitter, snow, thunder) keep their approved files, and regenerating them only changes tiny random details. Every sound is mono, 44.1 kHz and peaks at about -3 dB; the game sets the real volume (SFX_VOLUME)."""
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
SEEDED = False; COUNT = 0
def save(name, x, peak=0.7):
    global rng, COUNT
    if SEEDED: COUNT += 1; rng = np.random.default_rng(1000 + COUNT)  # second set: each sound has its own random stream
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


# ================================ second set: the rest of the flairs ===========================================================
SEEDED = True; rng = np.random.default_rng(1000)
def bell(freq, dur, decay, amp=1.0, partials=((1, 1.0), (2.76, 0.5), (5.4, 0.25), (8.93, 0.12))):
    t = T(dur); x = sum(a * np.sin(2 * np.pi * freq * r * t) * np.exp(-t / (decay / (1 + 0.6 * i))) for i, (r, a) in enumerate(partials))
    return amp * x * np.minimum(1, t / 0.001)
def pluck(freq, dur, decay, amp=1.0):
    t = T(dur); return amp * sum(a * np.sin(2 * np.pi * freq * r * t + 0.3 * r) * np.exp(-t / (decay / r)) for r, a in ((1, 1.0), (2.01, 0.5), (3.02, 0.25), (4.05, 0.12))) * np.minimum(1, t / 0.002)
def tick(dur, f_lo, f_hi, decay):
    t = T(dur); return bp(noise(len(t)), f_lo, f_hi) * np.exp(-t / decay)
def wind(n, f_lo, f_hi, swell):  # a soft breeze: band-limited noise with a slow swell
    return bp(noise(n), f_lo, f_hi) * swell
def slow_wobble(n, hz=6):  # a smooth 0..1 random curve
    w = lp(noise(n), hz, 1); w = (w - w.min()) / (w.max() - w.min() + 1e-9); return w

# hearts: a soft heartbeat (lub-dub, twice) under three little chime notes
t = T(1.7); x = np.zeros(len(t))
hb = T(0.25); thump = np.sin(2 * np.pi * np.cumsum(48 + 40 * np.exp(-hb / 0.04)) / SR) * np.exp(-hb / 0.07)
for at, a in ((0.0, 1.0), (0.2, 0.7), (0.75, 1.0), (0.95, 0.7)): place(x, thump * a, at)
place(x, bell(1318.5, 0.6, 0.3, 0.55, ((1, 1), (2, 0.25), (3, 0.08))), 0.05); place(x, bell(1568, 0.7, 0.35, 0.5, ((1, 1), (2, 0.25), (3, 0.08))), 0.32)
place(x, bell(2093, 0.8, 0.35, 0.4, ((1, 1), (2, 0.2))), 0.85)
save("hearts", x)

# thunder: a sharp crack, a few sparks and a long low rumble
t = T(2.4); n = len(t); x = noise(n) * np.exp(-t / 0.035) * 1.5 + lp(noise(n), 900) * np.exp(-t / 0.2) * 1.2
for at in (0.02, 0.05, 0.09): place(x, hp(noise(int(0.01 * SR)), 2500) * 0.8, at)
x += lp(noise(n), 150, 3) * (0.5 + slow_wobble(n, 5)) * np.exp(-t / 0.9) * np.minimum(1, t / 0.05) * 4
save("thunder", x)

# blaze: a whoomp of ignition and a roaring fire with crackles
t = T(3.4); n = len(t)
roar = (lp(noise(n), 800, 3) * 1.5 + bp(noise(n), 800, 3200) * 0.45) * np.minimum(1, t / 0.25) * np.minimum(1, (3.4 - t) / 1.2) ** 1.3
roar *= 0.7 + 0.3 * np.sin(2 * np.pi * 3.1 * t + np.sin(2 * np.pi * 0.7 * t))
whoomp = np.sin(2 * np.pi * np.cumsum(70 + 80 * np.exp(-t / 0.08)) / SR) * np.exp(-t / 0.22) * 1.3
crk = np.zeros(n)
for at in rng.uniform(0.1, 3.0, 70):
    i = int(at * SR); k = int(0.005 * SR); crk[i:i + k] += rng.standard_normal(k) * rng.uniform(0.3, 1.0) * np.hanning(k)
crk = hp(crk, 1200) * np.minimum(1, (3.4 - t) / 1.0)
save("blaze", roar + whoomp + crk * 1.5)

# flutter: soft, rounded wing flaps and three gentle low bells
t = T(1.9); n = len(t)
flap = lp(bp(noise(n), 250, 1700), 1800) * (0.5 + 0.5 * np.sin(2 * np.pi * 8 * t)) ** 2 * np.sin(np.pi * np.clip(t / 1.9, 0, 1)) ** 0.8
x = flap * 1.0
for f, at in ((1568, 0.25), (1976, 0.75), (2349, 1.25)): place(x, bell(f, 0.9, 0.35, 0.22, ((1, 1), (2.0, 0.12))), at)
save("flutter", x)

# snow: a soft breeze and tiny bells
t = T(2.6); n = len(t); x = wind(n, 250, 1400, np.sin(np.pi * t / 2.6) ** 1.5 * 0.35)
for at in np.sort(rng.uniform(0.1, 2.0, 8)): place(x, bell(rng.choice([2093, 2637, 3136, 3951]), 0.7, 0.3, rng.uniform(0.25, 0.55), ((1, 1), (2.76, 0.3))), at)
save("snow", x)

# coinshower: lots of little coin clinks, thickest in the middle
t = T(3.5); x = np.zeros(len(t))
for at in np.sort(3.2 * rng.beta(1.5, 2.0, 52)):
    f = rng.uniform(0.85, 1.25); place(x, bell(2800 * f, 0.25, 0.07, rng.uniform(0.35, 1.0), ((1, 1), (1.47, 0.6), (2.1, 0.35), (2.9, 0.15))), at)
save("coinshower", x)

# firework: a rising whistle, a boom and a crackling shower of sparks
t = T(2.6); n = len(t); x = np.zeros(n)
wh = T(0.55); place(x, np.sin(2 * np.pi * np.cumsum(900 + 1900 * (wh / 0.55) ** 1.5) / SR) * np.sin(np.pi * wh / 0.55) ** 0.6 * 0.35, 0.0)
bt_ = T(0.9); place(x, np.sin(2 * np.pi * np.cumsum(80 + 60 * np.exp(-bt_ / 0.1)) / SR) * np.exp(-bt_ / 0.3) * 1.3 + lp(noise(len(bt_)), 1800) * np.exp(-bt_ / 0.12) * 1.4, 0.56)
for at in rng.uniform(0.7, 2.3, 34): place(x, hp(noise(int(0.004 * SR)), 3000) * rng.uniform(0.2, 0.8) * (1 - (at - 0.7) / 2.0), at)
for f, at in ((3136, 0.8), (3951, 1.0), (4699, 1.3), (2637, 1.7)): place(x, ping(f, 0.5, 0.2, 0.25), at)
save("firework", x)

# rustle: dry leaves crinkling in a breeze
t = T(2.7); n = len(t); x = wind(n, 300, 1500, np.sin(np.pi * t / 2.7) * 0.25); sk = np.zeros(n)
for at in np.sort(2.4 * rng.beta(2, 2, 46)):
    d = rng.uniform(0.015, 0.06); place(sk, bp(noise(int(d * SR)), rng.uniform(1800, 4500), rng.uniform(6000, 9000)) * np.hanning(int(d * SR)) * rng.uniform(0.3, 1.0), at)
save("rustle", x + sk * 1.2)

# popper: a pop, a streamer swish and falling confetti
t = T(1.5); n = len(t)
x = lp(noise(n), 3500) * np.exp(-t / 0.018) * 1.6 + np.sin(2 * np.pi * np.cumsum(330 - 230 * (1 - np.exp(-t / 0.03))) / SR) * np.exp(-t / 0.06) * 1.2
sw = T(0.5); place(x, bp(noise(len(sw)), 900, 6000) * np.sin(np.pi * sw / 0.5) * 0.3, 0.03)
for at in np.sort(rng.uniform(0.1, 1.2, 26)): place(x, tick(0.05, 3500, 9000, 0.012) * (1.2 - at) * 0.5, at)
save("popper", x)

# bubbles: a stream of tiny watery bubbles popping
t = T(2.4); x = np.zeros(len(t))
for at in np.sort(rng.uniform(0.0, 2.0, 16)):
    f = rng.uniform(500, 1300); g = T(0.12); place(x, np.sin(2 * np.pi * np.cumsum(f * (1 + 0.45 * (1 - np.exp(-g / 0.03)))) / SR) * np.exp(-g / 0.03) * rng.uniform(0.4, 1.0), at)
for at in rng.uniform(0.2, 2.2, 6): place(x, hp(noise(int(0.003 * SR)), 2500) * 0.4, at)
save("bubbles", x)

# blossom: soft plucked notes (a pentatonic run) over a faint breeze
t = T(3.0); n = len(t); x = wind(n, 300, 1200, np.sin(np.pi * t / 3.0) * 0.12)
for f, at in ((587.3, 0.0), (740, 0.4), (880, 0.8), (987.8, 1.3), (1174.7, 1.8), (880, 2.2)): place(x, pluck(f, 0.9, 0.45, 0.7), at)
save("blossom", x)

# marimba: a quick wooden run up and down
t = T(2.3); x = np.zeros(len(t))
for i, f in enumerate([523.3, 587.3, 659.3, 784, 880, 1046.5, 880, 784, 659.3, 784]):
    tt = T(0.4); place(x, (np.sin(2 * np.pi * f * tt) + 0.35 * np.sin(2 * np.pi * f * 4 * tt) * np.exp(-tt / 0.04)) * np.exp(-tt / 0.18) * np.minimum(1, tt / 0.002), i * 0.16)
save("marimba", x)

# glow: a soft glowing chord with a few slow sparkles
t = T(3.4); x = sum(np.sin(2 * np.pi * f * t + p) * a for f, p, a in ((220, 0, 1), (220.7, 1, 0.8), (330, 2, 0.6), (440, 3, 0.45), (554.4, 4, 0.3))) * np.sin(np.pi * t / 3.4) ** 1.6 * 0.5
for f, at in ((3136, 0.4), (3951, 1.0), (4699, 1.6), (2637, 2.1), (3322, 2.5)): place(x, bell(f, 0.9, 0.4, 0.3, ((1, 1), (2.01, 0.2))), at)
save("glow", x)

# balloon: a stretchy rubbery squeak (the pops come from "bpop", timed to each real pop)
t = T(0.5); sq = T(0.45)
x = np.zeros(len(t)); place(x, lp(np.sin(2 * np.pi * np.cumsum(900 + 1100 * (sq / 0.45) ** 1.3 + 40 * np.sin(2 * np.pi * 40 * sq)) / SR) * 0.4 + bp(noise(len(sq)), 1500, 3500) * 0.1, 3500) * np.sin(np.pi * sq / 0.45) ** 0.6, 0.0)
save("balloon", x)
# bpop: one rubbery balloon pop
pt = T(0.3); n = len(pt)
save("bpop", lp(noise(n), 3200) * np.exp(-pt / 0.014) * 1.4 + np.sin(2 * np.pi * np.cumsum(190 - 90 * (1 - np.exp(-pt / 0.03))) / SR) * np.exp(-pt / 0.05) * 1.1 + bp(noise(n), 500, 2000) * np.exp(-pt / 0.06) * 0.35)

# gems: glassy clinks cascading
t = T(2.8); x = np.zeros(len(t))
for at in np.sort(2.3 * rng.beta(1.3, 1.8, 20)): place(x, bell(rng.uniform(1700, 3300), 0.9, 0.45, rng.uniform(0.3, 1.0)), at)
sw = T(0.6); place(x, bp(noise(len(sw)), 3000, 9000) * np.sin(np.pi * sw / 0.6) * 0.15, 0.0)
save("gems", x)

# paws: soft pitter-patter of footsteps
t = T(3.8); x = np.zeros(len(t)); at = 0.0
for i in range(15):
    f = rng.choice([110, 140, 90]); pt = T(0.12); place(x, (np.sin(2 * np.pi * np.cumsum(f * (1 + 0.8 * np.exp(-pt / 0.03))) / SR) * np.exp(-pt / 0.04) + lp(noise(len(pt)), 500) * np.exp(-pt / 0.015) * 0.5) * rng.uniform(0.55, 1.0), at)
    at += 0.2 if i % 2 == 0 else 0.3
save("paws", x)

# munch: a soft sizzle, four crunchy bites and a little kitchen bell
t = T(2.6); n = len(t); x = lp(hp(noise(n), 2500), 6000) * np.minimum(1, t / 0.1) * np.exp(-t / 0.25) * 0.08
for at in (0.45, 0.68, 0.92, 1.2):
    for k in range(7): place(x, lp(tick(0.03, 1200, 4500, 0.007), 4800) * rng.uniform(0.4, 1.0), at + rng.uniform(0, 0.07))
    place(x, np.sin(2 * np.pi * np.cumsum(150 - 60 * (1 - np.exp(-T(0.1) / 0.03))) / SR) * np.exp(-T(0.1) / 0.04) * 0.7, at)
place(x, bell(1760, 1.1, 0.5, 0.6, ((1, 1), (2.01, 0.15))), 1.6); place(x, bell(2349, 1.0, 0.45, 0.4, ((1, 1), (2.01, 0.15))), 1.75)
save("munch", x)

# applause: a crowd clapping, swelling and fading
t = T(4.0); n = len(t); x = np.zeros(n); env = np.clip(t / 0.6, 0, 1) * np.clip((4.0 - t) / 1.1, 0, 1)
for at in rng.uniform(0, 3.9, 640):
    if rng.random() > env[int(at * SR)]: continue
    d = rng.uniform(0.006, 0.014); place(x, bp(noise(int(d * SR)), rng.uniform(800, 2200), rng.uniform(3000, 6500)) * np.exp(-T(d) / 0.003) * rng.uniform(0.3, 1.0), at)
x += wind(n, 1000, 3500, env * 0.07)
save("applause", x)

# quack: a soft, rounded rubber-duck quack (low-passed, no sharp edge)
def quack_one(base=300):
    t = T(0.3); f = base + 140 * np.exp(-t / 0.06); car = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.5 * np.sin(4 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(6 * np.pi * np.cumsum(f) / SR)
    car *= 1 + 0.25 * np.sin(2 * np.pi * 55 * t)
    return lp(bp(car, 350, 1400), 1500) * np.minimum(1, t / 0.015) * np.exp(-t / 0.1) * np.minimum(1, (0.3 - t) / 0.05)
q = np.zeros(int(0.42 * SR)); place(q, quack_one(), 0.0); place(q, quack_one(260) * 0.45, 0.17)
save("quack", q)

# splash: a gentle watery plop with a few drips (low-passed)
t = T(0.8); n = len(t); x = lp(bp(noise(n), 250, 2200), 2500) * np.exp(-t / 0.11) * np.minimum(1, t / 0.012)
g = T(0.3); place(x, np.sin(2 * np.pi * np.cumsum(200 + 200 * np.exp(-g / 0.05)) / SR) * np.exp(-g / 0.08) * 0.7, 0.0)
for at in (0.12, 0.22, 0.31): place(x, np.sin(2 * np.pi * np.cumsum(600 + 600 * (1 - np.exp(-T(0.09) / 0.03))) / SR) * np.exp(-T(0.09) / 0.03) * 0.25 * np.minimum(1, (0.09 - T(0.09)) / 0.02), at)
save("splash", x)

# buzz: a bee flying past (pitch rises then falls), with a rough wing buzz
t = T(1.1); f = 215 * (1.09 - 0.18 * (t / 1.1)) + 6 * np.sin(2 * np.pi * 5 * t)
car = 2 * ((np.cumsum(f) / SR) % 1) - 1; car *= 0.6 + 0.4 * np.sin(2 * np.pi * 112 * t) ** 2
save("buzz", (bp(car, 400, 1400) + 0.7 * bp(car, 1400, 3200)) * np.sin(np.pi * np.clip(t / 1.1, 0, 1)) ** 0.9)

# skitter: tiny feet scurrying in quick little runs
t = T(1.4); x = np.zeros(len(t)); at = 0.0
for run in range(6):
    for k in range(rng.integers(4, 8)):
        place(x, tick(0.02, 2800, 7500, 0.003) * rng.uniform(0.4, 1.0), at); at += rng.uniform(0.018, 0.03)
    at += rng.uniform(0.05, 0.11)
save("skitter", x)

# origami: crisp paper folding crinkles and two soft flute notes
t = T(2.0); n = len(t); x = np.zeros(n)
for at in np.sort(rng.uniform(0.0, 1.0, 11)): d = rng.uniform(0.015, 0.04); place(x, bp(noise(int(d * SR)), rng.uniform(3000, 5000), rng.uniform(8000, 10000)) * np.hanning(int(d * SR)) * rng.uniform(0.3, 1.0), at)
def flute(f, dur, amp):
    tt = T(dur); vib = 1 + 0.006 * np.sin(2 * np.pi * 5.5 * tt); env = np.sin(np.pi * np.clip(tt / dur, 0, 1)) ** 0.6
    return amp * (np.sin(2 * np.pi * np.cumsum(f * vib) / SR) + 0.15 * np.sin(2 * np.pi * np.cumsum(2 * f * vib) / SR) + 0.12 * bp(noise(len(tt)), f, 2 * f)) * env
place(x, flute(1318.5, 0.9, 0.4), 0.3); place(x, flute(1568, 0.9, 0.35), 0.95)
save("origami", x)

# blub: underwater bubbles
t = T(1.7); x = lp(noise(len(t)), 500) * 0.04 * np.sin(np.pi * t / 1.7)
for at in np.sort(rng.uniform(0, 1.4, 8)):
    f0 = rng.uniform(170, 400); g = T(0.16); place(x, np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.6 * (1 - np.exp(-g / 0.04)))) / SR) * np.exp(-g / 0.05) * rng.uniform(0.5, 1.0), at)
save("blub", x)

# rattle: a die clacking against the floor
t = T(0.5); x = np.zeros(len(t))
for at, a in ((0.0, 1.0), (0.09, 0.75), (0.16, 0.5), (0.21, 0.35)):
    place(x, (tick(0.03, 1500, 6000, 0.005) * 1.2 + np.sin(2 * np.pi * 620 * T(0.03)) * np.exp(-T(0.03) / 0.008) * 0.6) * a, at)
save("rattle", x)

# rainbow: a bright harp glissando with a shimmer
t = T(2.0); x = np.zeros(len(t))
for i, f in enumerate([523.3, 587.3, 659.3, 784, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349, 2637, 3136]): place(x, pluck(f, 1.0, 0.5, 0.6 + 0.03 * i), i * 0.07)
place(x, bell(3136, 1.0, 0.5, 0.5, ((1, 1), (2, 0.3), (3, 0.1))), 1.05); place(x, bell(4186, 0.9, 0.4, 0.35, ((1, 1), (2, 0.2))), 1.12)
sw = T(1.2); place(x, np.sin(2 * np.pi * np.cumsum(900 + 3200 * (sw / 1.2)) / SR) * np.sin(np.pi * sw / 1.2) * 0.06, 0.0)
save("rainbow", x)


# ================================ monthly flairs ===============================================================================
# rain: soft spring rain
t = T(4.0); n = len(t)
x = lp(bp(noise(n), 1500, 7000), 6000) * 0.2 * np.minimum(1, t / 0.6) * np.minimum(1, (4.0 - t) / 0.9)
for at in rng.uniform(0, 3.8, 90): place(x, ping(rng.uniform(1500, 3000), 0.08, 0.02, rng.uniform(0.05, 0.25)), at)
save("rain", x)

# whack: a stick hitting a pinata (thump, crack, paper crunch)
t = T(0.55); n = len(t)
x = np.sin(2 * np.pi * np.cumsum(200 - 110 * (1 - np.exp(-t / 0.03))) / SR) * np.exp(-t / 0.07) * 1.2 + bp(noise(n), 700, 3500) * np.exp(-t / 0.02) * 1.2 + bp(noise(n), 1500, 5000) * np.exp(-t / 0.12) * np.minimum(1, t / 0.02) * 0.25
save("whack", x)

# candy: candy spilling and rattling
t = T(1.8); n = len(t); x = np.zeros(n)
for at in np.sort(1.5 * rng.beta(1.2, 2.2, 55)): place(x, lp(tick(0.03, 2000, 6500, 0.006), 6500) * rng.uniform(0.3, 1.0), at)
for at in np.sort(1.4 * rng.beta(1.2, 2.0, 12)): place(x, ping(rng.uniform(2200, 3800), 0.12, 0.04, rng.uniform(0.15, 0.5)), at)
x += lp(bp(noise(n), 2500, 7000), 6000) * 0.05 * np.exp(-t / 0.8)
save("candy", x)

# wave: a rolling wave swells, crests and fizzes away
t = T(3.6); n = len(t)
swell = np.exp(-((t - 1.3) / 0.8) ** 2)
x = lp(noise(n), 450, 2) * swell * 5 + lp(bp(noise(n), 300, 2500), 2800) * np.sin(np.pi * np.clip(t / 3.6, 0, 1)) * 0.25 + lp(hp(noise(n), 2500), 6000) * np.exp(-((t - 1.8) / 0.9) ** 2) * 0.1
save("wave", x)

# stamp: a rubber stamp thumping onto paper
t = T(0.4); n = len(t)
x = np.sin(2 * np.pi * np.cumsum(130 - 70 * (1 - np.exp(-t / 0.03))) / SR) * np.exp(-t / 0.06) * 1.2 + lp(bp(noise(n), 600, 3000), 3200) * np.exp(-t / 0.025) * 0.9
save("stamp", x)

# ghost: a wavering, breathy "ooooo"
t = T(2.0); n = len(t); f = 420 + 220 * np.sin(np.pi * np.clip(t / 2.0, 0, 1)) + 12 * np.sin(2 * np.pi * 5.5 * t)
ph = 2 * np.pi * np.cumsum(f) / SR; env = np.sin(np.pi * np.clip(t / 2.0, 0, 1)) ** 1.2
x = (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * env * (0.8 + 0.2 * np.sin(2 * np.pi * 6 * t)) + lp(noise(n), 900) * env * 0.12
save("ghost", x)

# harvest: a basket rustle and soft produce thumps
t = T(3.4); n = len(t); x = wind(n, 300, 1400, np.sin(np.pi * np.clip(t / 3.4, 0, 1)) * 0.12)
for at in np.sort(rng.uniform(0.2, 3.0, 11)):
    f0 = rng.uniform(80, 140); g = T(0.14); place(x, (np.sin(2 * np.pi * np.cumsum(f0 * (1 + 0.8 * np.exp(-g / 0.03))) / SR) * np.exp(-g / 0.05) + lp(noise(len(g)), 600) * np.exp(-g / 0.02) * 0.4) * rng.uniform(0.5, 1.0), at)
save("harvest", x)

# sleighbells: a gentle jingle that shakes along
t = T(3.4); n = len(t); x = np.zeros(n)
for at in np.arange(0.0, 3.0, 0.3):
    for k in range(9): place(x, lp(bell(rng.uniform(2200, 4200), 0.25, 0.07, rng.uniform(0.15, 0.4), ((1, 1), (2.7, 0.3))), 7000), at + rng.uniform(0, 0.12))
x *= np.minimum(1, t / 0.3) * np.minimum(1, (3.4 - t) / 0.8)
save("sleighbells", x)
