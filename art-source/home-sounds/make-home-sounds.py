#!/usr/bin/env python3
"""Makes the Home-screen tap sounds that are too characterful for a plain oscillator (a meow, a bark, an engine rev, a soda fizz, a coin,
a crackling fire, a happy creature call) and writes them to sfx/home/*.flac. Run from the repo root:  python3 art-source/home-sounds/make-home-sounds.py
Needs numpy, scipy and ffmpeg. Everything is synthesized here (no samples); each sound has its own random seed so editing one never changes another.
Voices are made with a source (a buzzing pulse train plus breath) pushed through moving resonances (formants), the way a mouth shapes a vowel."""
import numpy as np, subprocess, os, tempfile, zlib
from scipy.signal import butter, lfilter
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(1)
OUT = os.path.join(os.path.dirname(__file__), "..", "..", "sfx", "home")
os.makedirs(OUT, exist_ok=True)

def T(sec): return np.arange(int(SR * sec)) / SR
def lp(x, f, o=2): b, a = butter(o, f / (SR / 2), "low"); return lfilter(b, a, x)
def hp(x, f, o=2): b, a = butter(o, f / (SR / 2), "high"); return lfilter(b, a, x)
def bp(x, lo, hi, o=2): b, a = butter(o, [lo / (SR / 2), hi / (SR / 2)], "band"); return lfilter(b, a, x)
def start(name):
    global rng; rng = np.random.default_rng(zlib.crc32(name.encode()))
def noise(n): return rng.standard_normal(n)
def place(buf, snd, at):
    i = int(at * SR); n = min(len(snd), len(buf) - i)
    if n > 0: buf[i:i + n] += snd[:n]
def interp(points, n):  # a curve through (time fraction, value) points, as n samples
    xs, ys = zip(*points); return np.interp(np.linspace(0, 1, n), xs, ys)
def env(n, attack=0.01, release=0.05, total=None):
    t = np.arange(n) / SR; e = np.minimum(1, t / attack) * np.minimum(1, (n / SR - t) / release); return np.clip(e, 0, 1)
def save(name, x, peak=0.7):
    x = x.copy(); n = int(0.004 * SR); x[:n] *= np.linspace(0, 1, n); x[-int(0.02 * SR):] *= np.linspace(1, 0, int(0.02 * SR))
    x = x / (np.max(np.abs(x)) + 1e-9) * peak
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, name + ".wav"); wavfile.write(w, SR, (x * 32767).astype(np.int16))
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-ac", "1", os.path.join(OUT, name + ".flac")], check=True)
    print(name, round(len(x) / SR, 2), "s")

def voice(f0, formants, bws, gains, rough=0.0, breath=0.05, block=64):
    """f0: pitch per sample (Hz). formants: list of per-sample centre curves. bws: bandwidths (Hz). gains: level of each resonance."""
    n = len(f0)
    phase = np.cumsum(f0) / SR
    src = 2 * (phase % 1) - 1                                   # a buzzing saw
    src = src - np.concatenate(([0], src[:-1])) * 0.0
    src = src * (1 - rough) + rough * noise(n)                  # roughness: a growl or a bark's grit
    src = src + breath * noise(n)
    out = np.zeros(n); zis = [np.zeros(2) for _ in formants]
    for s in range(0, n, block):
        e = min(n, s + block)
        for k, (fc, bw, g) in enumerate(zip(formants, bws, gains)):
            f = fc[s]; r = np.exp(-np.pi * bw / SR); th = 2 * np.pi * f / SR
            y, zis[k] = lfilter([1 - r], [1, -2 * r * np.cos(th), r * r], src[s:e], zi=zis[k]); out[s:e] += g * y
    return out

# ---- meow: "mee-ow" -------------------------------------------------------------------------------------------------------
start("meow"); d = 0.78; n = int(d * SR)
f0 = interp([(0, 430), (.12, 640), (.3, 820), (.5, 760), (.75, 560), (1, 430)], n) * (1 + 0.012 * np.sin(2 * np.pi * 6 * np.arange(n) / SR)) * (1 + 0.004 * lp(noise(n), 30, 1) * 8)
F1 = interp([(0, 320), (.15, 360), (.4, 560), (.6, 820), (1, 560)], n)         # ee -> ow : the mouth opens
F2 = interp([(0, 1900), (.2, 2500), (.45, 1800), (.65, 1250), (1, 1000)], n)
F3 = interp([(0, 3000), (1, 2800)], n)
x = voice(f0, [F1, F2, F3], [90, 140, 220], [1.0, 0.7, 0.3], rough=0.04, breath=0.04)
x *= env(n, 0.03, 0.12) * interp([(0, .6), (.1, 1), (.55, .95), (1, .5)], n)
x = lp(x, 6000); save("meow", x)

# ---- bark: "wuff wuff" (two short, gritty barks) ---------------------------------------------------------------------------
start("bark"); x = np.zeros(int(0.62 * SR))
for at, top in ((0.0, 460), (0.27, 500)):
    d = 0.17; n = int(d * SR)
    f0 = interp([(0, top), (.25, top * .85), (1, top * .58)], n)
    F1 = interp([(0, 800), (.3, 700), (1, 550)], n); F2 = interp([(0, 1500), (.4, 1250), (1, 1000)], n); F3 = interp([(0, 2700), (1, 2300)], n)
    b = voice(f0, [F1, F2, F3], [130, 180, 260], [1.0, 0.8, 0.35], rough=0.35, breath=0.15)
    b *= np.minimum(1, np.arange(n) / (0.004 * SR)) * np.exp(-np.arange(n) / SR / 0.075)
    place(x, b, at); place(x, hp(noise(int(0.02 * SR)), 1500) * np.exp(-T(0.02) / 0.006) * 0.6, at)   # the "huff" of the attack
save("bark", x)

# ---- chainsaw revving: an engine pulse train that climbs, falls and climbs again ------------------------------------------------
start("rev"); d = 1.3; n = int(d * SR)
rate = interp([(0, 28), (.1, 34), (.35, 118), (.5, 110), (.7, 40), (.82, 52), (.95, 125), (1, 105)], n)    # firings per second
phase = np.cumsum(rate) / SR; fire = np.diff(np.floor(phase), prepend=0) > 0
pulses = np.zeros(n); pulses[fire] = 0.6 + 0.4 * rng.random(fire.sum())
body = lfilter([1], [1, -1.6, 0.8], pulses)                              # a resonant "chuff" per firing
x = bp(body, 250, 3500) + 0.5 * bp(pulses, 1200, 5000) + 0.12 * lp(2 * (np.cumsum(rate * 2) / SR % 1) - 1, 1800)
x += 0.06 * bp(noise(n), 800, 4000) * interp([(0, .3), (.4, 1), (.7, .4), (1, 1)], n)   # chain and exhaust hiss
x *= env(n, 0.02, 0.08) * interp([(0, .55), (.35, 1), (.7, .6), (.95, 1), (1, .9)], n)
save("rev", x)

# ---- soda can: pssst, then a fizzing that thins out --------------------------------------------------------------------------
start("fizz"); d = 1.25; n = int(d * SR); t = np.arange(n) / SR
x = np.zeros(n)
place(x, hp(noise(int(0.012 * SR)), 1800) * np.exp(-T(0.012) / 0.003) * 1.0, 0.0)                            # the tab click
place(x, lp(noise(int(0.06 * SR)), 900) * np.exp(-T(0.06) / 0.02) * 0.6, 0.0)                              # the can's little thump
hiss = bp(noise(n), 3500, 12000) * (np.exp(-t / 0.3) * np.minimum(1, t / 0.02) * 0.9 + 0.08 * np.exp(-t / 0.9)) # the pssst
x += hiss * (0.55 + 0.45 * np.minimum(1, lp(np.abs(noise(n)), 60, 1) * 40))
for k in range(220):                                                                                         # tiny bubbles popping, fewer and fewer
    at = 0.04 + rng.random() ** 1.7 * 1.15; f = rng.uniform(2200, 7000); m = int(0.004 * SR); tt = np.arange(m) / SR
    place(x, np.sin(2 * np.pi * f * tt) * np.exp(-tt / 0.0012) * rng.uniform(0.05, 0.22), at)
save("fizz", x)

# ---- coin: ching-ching ------------------------------------------------------------------------------------------------------
def coin(freq, dur=0.5, amp=1.0):
    t = T(dur); partials = ((1, 1.0, 0.16), (2.32, 0.55, 0.09), (4.17, 0.35, 0.05), (6.7, 0.18, 0.03))
    return amp * sum(a * np.sin(2 * np.pi * freq * r * t + 0.3 * i) * np.exp(-t / dec) for i, (r, a, dec) in enumerate(partials)) * np.minimum(1, t / 0.0008)
start("coin"); x = np.zeros(int(0.7 * SR))
place(x, coin(2480, 0.6, 1.0), 0.0); place(x, hp(noise(int(0.01 * SR)), 3000) * np.exp(-T(0.01) / 0.002) * 0.5, 0.0)
place(x, coin(3320, 0.55, 0.85), 0.085); place(x, hp(noise(int(0.01 * SR)), 3000) * np.exp(-T(0.01) / 0.002) * 0.4, 0.085)
save("coin", x)

# ---- fire: a whoosh as it flares, then crackles that thin out ---------------------------------------------------------------------
start("fire"); d = 1.1; n = int(d * SR); t = np.arange(n) / SR
x = bp(noise(n), 150, 2200) * np.sin(np.pi * np.clip(t / 0.5, 0, 1)) ** 2 * 0.9 * (t < 0.5) + lp(noise(n), 400) * np.exp(-t / 0.5) * 0.35
for k in range(26):
    at = 0.05 + rng.random() ** 1.5 * 0.95; m = int(rng.uniform(0.004, 0.016) * SR)
    place(x, bp(noise(m), rng.uniform(900, 2500), rng.uniform(3500, 7500)) * np.exp(-np.arange(m) / SR / rng.uniform(0.002, 0.006)) * rng.uniform(0.3, 1.2), at)
save("fire", x)

# ---- happy creature call: a bouncy "yo-weee" ------------------------------------------------------------------------------------
start("gator"); d = 0.95; n = int(d * SR); tt = np.arange(n) / SR
f0 = interp([(0, 330), (.14, 420), (.2, 360), (.3, 560), (.55, 980), (.72, 1060), (.86, 900), (1, 620)], n) * (1 + 0.025 * np.sin(2 * np.pi * 7 * tt) * np.clip((tt - .35) / .2, 0, 1))
F1 = interp([(0, 520), (.2, 440), (.3, 360), (.55, 320), (1, 340)], n)              # "yo" opens, then "weee" closes to a bright ee
F2 = interp([(0, 900), (.2, 1000), (.3, 2000), (.55, 2750), (1, 2600)], n)
F3 = interp([(0, 2600), (1, 3300)], n)
x = voice(f0, [F1, F2, F3], [100, 160, 240], [1.0, 0.8, 0.45], rough=0.02, breath=0.05)
x *= env(n, 0.03, 0.1) * interp([(0, .7), (.15, 1), (.3, .85), (.6, 1), (1, .5)], n)
x = lp(x, 6500); save("gator", x)

# ---- monkey: "oo-oo-oo-AH-AH" (rising hoots, then excited chatter) ---------------------------------------------------------------
def syl(dur, pitches, v1, v2, rough=0.04, breath=0.05, bw=(110, 170, 240), vib=0.0, shape=None):
    """One sung/called syllable: pitch curve points, and the first two vowel resonances as (start, end) pairs."""
    n = int(dur * SR); tt = np.arange(n) / SR
    f0 = interp(pitches, n) * (1 + vib * np.sin(2 * np.pi * 6.5 * tt))
    F1 = interp([(0, v1[0]), (1, v1[1])], n); F2 = interp([(0, v2[0]), (1, v2[1])], n); F3 = interp([(0, 2800), (1, 2900)], n)
    y = voice(f0, [F1, F2, F3], list(bw), [1.0, 0.7, 0.3], rough=rough, breath=breath)
    return y * env(n, 0.012, 0.03) * (interp(shape, n) if shape else 1)
start("monkey"); x = np.zeros(int(1.15 * SR))
for k, at in enumerate((0.0, 0.17, 0.34)):                 # oo, oo, oo : each hoot rises a little higher
    p = 520 + 60 * k; place(x, syl(0.13, [(0, p * .8), (.5, p), (1, p * 1.12)], (330, 360), (800, 900)), at)
for k, at in enumerate((0.58, 0.8)):                       # AH, AH : an open-mouthed shriek, higher and rougher
    p = 880 - 60 * k; place(x, syl(0.19, [(0, p * 1.1), (.3, p * 1.35), (1, p * .85)], (700, 820), (1250, 1150), rough=0.22, vib=0.02), at)
save("monkey", x)

# ---- elephant: a brassy trumpet that swoops up, blares and tails off ----------------------------------------------------------------
start("elephant"); d = 1.05; n = int(d * SR); tt = np.arange(n) / SR
f0 = interp([(0, 300), (.12, 480), (.3, 760), (.62, 800), (.8, 720), (1, 430)], n) * (1 + 0.018 * np.sin(2 * np.pi * 9 * tt) * np.clip((tt - .25) / .2, 0, 1) + 0.006 * lp(noise(n), 40, 1) * 10)
F1 = interp([(0, 550), (.3, 700), (1, 620)], n); F2 = interp([(0, 1100), (.3, 1500), (1, 1250)], n); F3 = interp([(0, 2600), (1, 2900)], n)
x = voice(f0, [F1, F2, F3], [160, 220, 300], [1.0, 0.9, 0.5], rough=0.3, breath=0.2)
x *= env(n, 0.04, 0.2) * interp([(0, .45), (.25, 1), (.7, .9), (1, .35)], n)
x = lp(x, 7000); save("elephant", x)

# ---- frog: "rib-bit" (two low croaks, each a fast rattle of pulses) ------------------------------------------------------------------
start("frog"); x = np.zeros(int(0.7 * SR))
for at, d, pitch, rate in ((0.0, 0.2, 210, 52), (0.26, 0.3, 175, 44)):
    n = int(d * SR); tt = np.arange(n) / SR
    f0 = interp([(0, pitch * 1.25), (.4, pitch), (1, pitch * .85)], n)
    src = voice(f0, [interp([(0, 500), (1, 650)], n), interp([(0, 1400), (1, 1000)], n), interp([(0, 2500), (1, 2300)], n)], [140, 200, 280], [1.0, .7, .3], rough=0.12, breath=0.06)
    gate = 0.35 + 0.65 * (0.5 + 0.5 * np.sin(2 * np.pi * rate * tt - np.pi / 2)) ** 2          # the throat sac fluttering
    place(x, src * gate * env(n, 0.01, 0.05) * interp([(0, .8), (.5, 1), (1, .5)], n), at)
save("frog", x)

# ---- parrot: a raspy "squaaawk" with a cheeky little "hello" after it ------------------------------------------------------------------
start("parrot"); x = np.zeros(int(0.85 * SR))
place(x, syl(0.3, [(0, 900), (.15, 1500), (.5, 1250), (1, 800)], (900, 700), (1700, 1300), rough=0.35, breath=0.15, bw=(160, 230, 320), vib=0.015,
             shape=[(0, .5), (.15, 1), (.7, .8), (1, .3)]), 0.0)
place(x, syl(0.12, [(0, 700), (1, 900)], (450, 700), (1500, 1400), rough=0.08, bw=(130, 180, 260)), 0.42)          # "hel-"
place(x, syl(0.2, [(0, 900), (.5, 850), (1, 620)], (800, 380), (1300, 900), rough=0.08, bw=(130, 180, 260)), 0.56)  # "-lo"
save("parrot", x)

# ---- penguin: a honking "aak-aak-aaak" bray ---------------------------------------------------------------------------------------------
start("penguin"); x = np.zeros(int(0.8 * SR))
for at, d, p in ((0.0, 0.16, 520), (0.2, 0.16, 500), (0.4, 0.34, 470)):
    place(x, syl(d, [(0, p * 1.15), (.3, p), (1, p * .82)], (700, 600), (1300, 1100), rough=0.28, breath=0.12, bw=(170, 230, 320),
                 shape=[(0, .6), (.2, 1), (1, .5)]), at)
save("penguin", x)

# ---- dragon: a deep rumbling growl that swells, with a hot breath on top -----------------------------------------------------------------
start("dragon"); d = 1.2; n = int(d * SR); tt = np.arange(n) / SR
f0 = interp([(0, 70), (.3, 88), (.6, 80), (1, 55)], n) * (1 + 0.05 * lp(noise(n), 25, 1) * 8)
rumble = voice(f0, [interp([(0, 300), (1, 250)], n), interp([(0, 700), (1, 500)], n), interp([(0, 1500), (1, 1200)], n)], [120, 200, 300], [1.0, .6, .25], rough=0.25, breath=0.1)
rumble *= 0.6 + 0.4 * (0.5 + 0.5 * np.sin(2 * np.pi * 28 * tt))                                       # the throat vibrating
breath = bp(noise(n), 500, 3500) * np.sin(np.pi * np.clip((tt - .25) / .85, 0, 1)) ** 2 * 0.5            # fire breath swelling in
x = (rumble + breath) * env(n, 0.05, 0.25) * interp([(0, .5), (.3, 1), (.7, .85), (1, .3)], n)
x = lp(x, 4500); save("dragon", x)

# ---- hamster: a quick run of squeaks, "eek-eek-eek" ------------------------------------------------------------------------------------
start("hamster"); x = np.zeros(int(0.6 * SR))
for k, at in enumerate((0.0, 0.14, 0.28, 0.42)):
    p = 2000 + 150 * (k % 2) + 60 * k
    place(x, syl(0.1, [(0, p * .85), (.35, p * 1.15), (1, p * .9)], (900, 1000), (2800, 2600), rough=0.02, breath=0.03, bw=(120, 180, 260), shape=[(0, .6), (.3, 1), (1, .4)]) * (1 - .08 * k), at)
save("hamster", x)

# ---- sleigh bells: a quick shake, a dozen small bells ringing over each other ------------------------------------------------------------
start("bells"); x = np.zeros(int(0.9 * SR))
for k in range(16):
    at = rng.random() ** 1.3 * 0.42; f = rng.choice([2500, 2900, 3300, 3700, 4200]) * rng.uniform(.97, 1.03); m = int(0.34 * SR); tt = np.arange(m) / SR
    bell = sum(a * np.sin(2 * np.pi * f * r * tt) * np.exp(-tt / dec) for r, a, dec in ((1, 1, .11), (1.51, .6, .07), (2.76, .35, .045), (4.1, .2, .03)))
    place(x, bell * rng.uniform(.25, 1) * np.minimum(1, tt / 0.0006), at)
x = x * np.exp(-np.arange(len(x)) / SR / 0.45)
save("bells", x)
