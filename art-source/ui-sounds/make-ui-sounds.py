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

# ---- shop purchases and the capsule machine ---------------------------------------------------------------------------------
# spend: coins paid out, three quick metal clinks
start("spend"); x = np.zeros(int(0.5 * SR))
for at, f, a in ((0.0, 2350, 0.8), (0.07, 2750, 0.7), (0.15, 3100, 0.6)):
    place(x, bell(f, 0.3, 0.07, a, ((1, 1), (2.4, 0.4), (4.1, 0.15))), at); place(x, lp(tick(0.02, 3000, 9000, 0.004), 9000) * 0.4, at)
save("spend", x)

# equip: a tidy snap with a small rising "ding"
start("equip"); x = np.zeros(int(0.35 * SR))
place(x, lp(tick(0.03, 900, 5000, 0.006), 5000) * 0.9, 0.0); place(x, thump(300, 170, 0.08, 0.025) * 0.5, 0.0)
place(x, ping(1320, 0.3, 0.07, 0.5), 0.03); place(x, ping(1980, 0.3, 0.09, 0.4), 0.075)
save("equip", x)

# coin-in: a coin dropped into the slot: a bright clink and a short slide
start("coin-in"); x = np.zeros(int(0.45 * SR))
place(x, bell(2600, 0.25, 0.06, 0.8, ((1, 1), (2.3, 0.45), (3.9, 0.2))), 0.0)
t = T(0.16); place(x, bp(noise(len(t)), 1500, 5000) * np.sin(np.pi * t / 0.16) * 0.18, 0.03)
place(x, thump(220, 120, 0.1, 0.03) * 0.35, 0.2)
save("coin-in", x)

# crank: the capsule machine's handle turning: a ratchet of clicks that slow down, with a low rumble underneath
start("crank"); x = np.zeros(int(0.95 * SR)); at = 0.0; gap = 0.045
while at < 0.8:
    place(x, lp(tick(0.025, 600, 3500, 0.006), 3500) * 0.8, at); place(x, thump(150, 90, 0.05, 0.015) * 0.25, at); at += gap; gap *= 1.07
t = T(0.95); place(x, lp(noise(len(t)), 220) * np.sin(np.pi * np.clip(t / 0.95, 0, 1)) * 0.25, 0.0)
save("crank", x)

# capdrop: a capsule rolling out and falling: a short whoosh, then two hollow plastic knocks that get softer
start("capdrop"); x = np.zeros(int(0.8 * SR))
t = T(0.22); place(x, lp(bp(noise(len(t)), 400, 3000), 2600) * np.sin(np.pi * t / 0.22) ** 2 * 0.35, 0.0)
for at, a, f in ((0.24, 0.9, 520), (0.4, 0.5, 600), (0.5, 0.25, 680)):
    place(x, ping(f, 0.12, 0.018, a), at); place(x, lp(tick(0.03, 800, 4000, 0.006), 4000) * a * 0.5, at)
save("capdrop", x)

# cappulse: one low thump as the capsule shakes (the game raises the pitch for each pulse)
start("cappulse"); x = np.zeros(int(0.22 * SR)); place(x, thump(150, 70, 0.2, 0.06) * 0.9, 0.0); place(x, lp(tick(0.03, 500, 2500, 0.008), 2500) * 0.25, 0.0)
save("cappulse", x)

# capcrack: the capsule snaps open: a plastic crack and a soft shimmer
start("capcrack"); x = np.zeros(int(0.6 * SR))
place(x, bp(tick(0.05, 1500, 7000, 0.008), 1500, 7000) * 0.9, 0.0); place(x, ping(900, 0.1, 0.02, 0.4), 0.0)
for i, f in enumerate((1568, 2093, 2637)):
    place(x, ping(f, 0.4, 0.09, 0.3), 0.04 + 0.04 * i)
save("capcrack", x)

# ---- other players locking in -----------------------------------------------------------------------------------------------
# lockin: a tiny soft "bip" when another player locks in (the game raises the pitch a little for each one)
start("lockin"); x = np.zeros(int(0.16 * SR))
place(x, ping(880, 0.15, 0.03, 0.8), 0.0); place(x, ping(1760, 0.1, 0.015, 0.15), 0.0)
save("lockin", x)

# allin: everyone has locked in: two quick rising notes, a little brighter than the single bip
start("allin"); x = np.zeros(int(0.4 * SR))
place(x, bell(784, 0.3, 0.08, 0.7, ((1, 1), (2, 0.3), (3, 0.1))), 0.0); place(x, bell(1175, 0.3, 0.12, 0.8, ((1, 1), (2, 0.3), (3, 0.1))), 0.08)
save("allin", x)

# ---- round score tally (your own row counting up) ---------------------------------------------------------------------------
# tally: a small dry "tick" with a tiny ping, one for each bonus line that appears (the game raises the pitch a little for each one)
start("tally"); x = np.zeros(int(0.14 * SR))
place(x, lp(tick(0.02, 1200, 6000, 0.004), 6000) * 0.6, 0.0); place(x, ping(1500, 0.12, 0.025, 0.7), 0.0)
save("tally", x)

# tallyend: the total lands: a soft two-partial bell
start("tallyend"); x = np.zeros(int(0.5 * SR))
place(x, bell(1046.5, 0.45, 0.12, 0.8, ((1, 1), (2, 0.35), (3, 0.12))), 0.0); place(x, thump(180, 100, 0.1, 0.03) * 0.3, 0.0)
save("tallyend", x)

# ---- how the object comes in on the measuring screen (one soft sound per way of travelling; "slide" keeps the old swipe) -------
def swell(n, a=0.35, b=0.65):  # smooth rise and fall over n samples
    k = np.linspace(0, 1, n); return np.minimum(1, k / a) * np.minimum(1, (1 - k) / (1 - b))
def step(x, at, f=170, a=0.8, bright=0.3):
    place(x, thump(f * 1.0, f * 0.5, 0.09, 0.028) * a, at); place(x, lp(tick(0.03, 500, 3000, 0.008), 3000) * bright * a, at)

# Every entry sound is ENTRY_LEN long, the longest an object ever takes to arrive (a lying big object walking in and leaning up: 2.2 s of
# animation, played 1.2x slower). The game fades a sound out at the moment its object arrives, so a shorter entrance just ends it earlier.
ENTRY_LEN = 2.7
def over(period, first=0.0, jitter=0.0):  # moments spaced `period` apart (with a little jitter) until the sound ends
    out, at = [], first
    while at < ENTRY_LEN - 0.12:
        out.append(at); at += period * (1 + (rng.uniform(-jitter, jitter) if jitter else 0))
    return out
def bed(): return np.zeros(int(ENTRY_LEN * SR)), T(ENTRY_LEN)

start("entry-walk"); x, t = bed()
for i, at in enumerate(over(0.22)): step(x, at, 160 + 25 * (i % 2), 0.8 - 0.08 * (i % 3))
save("entry-walk", x)

start("entry-drive"); x, t = bed()
f = 62 + 38 * np.sin(np.pi * np.clip(t / 1.1, 0, 1) * 0.5) ** 2 + 4 * np.sin(2 * np.pi * 0.9 * t)   # an engine note that rises, then purrs on
eng = np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.6 + 0.4 * np.sin(2 * np.pi * 21 * t)); eng += 0.4 * np.sin(2 * np.pi * np.cumsum(2 * f) / SR)
x = lp(eng, 400) * swell(len(t), 0.1, 0.85) + lp(bp(noise(len(t)), 300, 2500), 1800) * swell(len(t), 0.15, 0.85) * 0.12
save("entry-drive", x)

start("entry-fly"); x, t = bed()
for at in over(0.17, 0.0, 0.08):
    n = int(0.16 * SR); place(x, lp(bp(noise(n), 250, 2200), 1800) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * rng.uniform(0.5, 0.75), at)
x += lp(noise(len(t)), 900) * swell(len(t), 0.2, 0.85) * 0.12
save("entry-fly", x)

start("entry-sail"); x, t = bed()
x = lp(bp(noise(len(t)), 150, 1400), 1000) * (0.55 + 0.45 * np.sin(2 * np.pi * 3.2 * t)) * swell(len(t), 0.15, 0.85) * 0.5
for at in over(0.42, 0.12, 0.2): place(x, lp(tick(0.12, 300, 1600, 0.04), 1400) * rng.uniform(0.25, 0.4), at)
save("entry-sail", x)

start("entry-roll"); x, t = bed()
x = lp(noise(len(t)), 260) * (0.6 + 0.4 * np.sin(2 * np.pi * 6.5 * t)) * swell(len(t), 0.1, 0.88) * 1.0
x += lp(bp(noise(len(t)), 500, 2500), 1500) * (0.5 + 0.5 * np.sin(2 * np.pi * 6.5 * t + 1.2)) * swell(len(t), 0.1, 0.88) * 0.15
save("entry-roll", x)

start("entry-bounce"); x, t = bed(); at, gap, a, k = 0.0, 0.38, 0.9, 0
while at < ENTRY_LEN - 0.15:
    f = 190 - 6 * k; place(x, thump(f * 1.5, f, 0.16, 0.05) * a, at); at += gap; gap = max(0.2, gap * 0.93); a = max(0.3, a * 0.9); k += 1
save("entry-bounce", x)

start("entry-scoot"); x, t = bed()
for at in over(0.16, 0.0, 0.1):
    n = int(0.1 * SR); place(x, lp(bp(noise(n), 700, 4500), 3500) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * rng.uniform(0.4, 0.55), at)
save("entry-scoot", x)

start("entry-waddle"); x, t = bed()
for i, at in enumerate(over(0.22)):
    step(x, at, 150, 0.6, 0.2); place(x, ping(520 + 130 * (i % 2), 0.1, 0.02, 0.18), at)
save("entry-waddle", x)

start("entry-skitter"); x, t = bed(); at = 0.0
while at < ENTRY_LEN - 0.15:                       # little runs of fast taps with a tiny pause between them
    for _ in range(int(rng.integers(6, 11))):
        place(x, lp(tick(0.018, 1000, 4500, 0.004), 4200) * rng.uniform(0.3, 0.6), at); at += rng.uniform(0.035, 0.07)
    at += rng.uniform(0.08, 0.2)
save("entry-skitter", x)

start("entry-skid"); x, t = bed()
tk = T(1.5)
place(x, lp(bp(noise(len(tk)), 1200, 4500), 3800) * swell(len(tk), 0.1, 0.3) * 0.4 * (1 - 0.7 * tk / 1.5), 0.0)       # a long scrape that slows down
place(x, lp(bp(noise(int(1.4 * SR)), 200, 1500), 1200) * swell(int(1.4 * SR), 0.1, 0.5) * 0.3, 1.2)                      # then a soft low settle
save("entry-skid", x)

start("entry-flap"); x, t = bed()
for i, at in enumerate(over(0.16, 0.0, 0.06)):
    a = 0.8 - 0.1 * (i % 3)
    place(x, thump(220, 110, 0.1, 0.03) * a * 0.6, at)
    n = int(0.12 * SR); place(x, lp(bp(noise(n), 400, 2500), 2000) * np.sin(np.pi * np.linspace(0, 1, n)) ** 2 * 0.5 * a, at)
save("entry-flap", x)

start("entry-tumble"); x, t = bed()
for at in over(0.2, 0.0, 0.3):
    f = rng.uniform(150, 215); a = rng.uniform(0.45, 0.8)
    place(x, thump(f * 1.3, f, 0.1, 0.035) * a * 0.8, at); place(x, lp(tick(0.04, 400, 2500, 0.01), 2500) * a * 0.3, at)
save("entry-tumble", x)

start("entry-swim"); x, t = bed()
x = lp(bp(noise(len(t)), 300, 3000), 2400) * (0.5 + 0.5 * np.sin(2 * np.pi * 4.5 * t)) ** 1.5 * swell(len(t), 0.15, 0.85) * 0.45
for at in over(0.23, 0.1, 0.25): f = rng.uniform(650, 1050); place(x, glide(f, f * 1.5, 0.07, 3) * np.exp(-T(0.07) / 0.03) * 0.25, at)
save("entry-swim", x)

# ---- Bluff: your own result on the summary --------------------------------------------------------------------------------
def pluck(freq, dur, decay, amp=1.0):  # a soft plucked-string note
    t = T(dur); return amp * (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t / (decay * 0.5))) * np.exp(-t / decay) * np.minimum(1, t / 0.002)

# bluff-nailed: you found the truth: two bright rising bell notes and a little sparkle
start("bluff-nailed"); x = np.zeros(int(0.8 * SR))
place(x, bell(784, 0.5, 0.2, 0.8, ((1, 1), (2, 0.35), (3, 0.12))), 0.0); place(x, bell(1175, 0.6, 0.28, 0.9, ((1, 1), (2, 0.35), (3, 0.12))), 0.11)
for i, f in enumerate((2349, 2794, 3136)): place(x, ping(f, 0.2, 0.05, 0.12), 0.2 + 0.05 * i)
save("bluff-nailed", x)

# bluff-fooled: you were fooled: a soft wobbly "bonk" that slides down (kind, not harsh)
start("bluff-fooled"); x = np.zeros(int(0.55 * SR)); t = T(0.45)
f = 420 - 150 * np.clip(t / 0.4, 0, 1); body = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.012 * np.sin(2 * np.pi * 7 * t))) / SR) * np.exp(-t / 0.15)
place(x, lp(body, 1200) * 0.8, 0.0); place(x, thump(160, 90, 0.1, 0.03) * 0.4, 0.0)
save("bluff-fooled", x)

# bluff-gotcha: the faker fooled people: three sly plucks, rising, the last one longer
start("bluff-gotcha"); x = np.zeros(int(0.9 * SR))
for at, f, d, a in ((0.0, 392, 0.2, 0.7), (0.13, 494, 0.2, 0.75), (0.26, 587, 0.5, 0.95)): place(x, pluck(f, d + 0.1, d * 0.5, a), at)
save("bluff-gotcha", x)

# bluff-notakers: nobody fell for it: one small hollow "dud"
start("bluff-notakers"); x = np.zeros(int(0.6 * SR)); t = T(0.5)
place(x, lp(np.sin(2 * np.pi * 196 * t) * np.exp(-t / 0.14), 900) * 0.7, 0.0); place(x, thump(140, 80, 0.12, 0.04) * 0.5, 0.0)
save("bluff-notakers", x)

# ---- the app-open jingle ("open") --------------------------------------------------------------------------------------------
# A tape measure is pulled out (ratchet clicks speeding up under a rising whistle), it SNAPS, a tiny "pip" is answered by a big
# round "BOMP" (small, then BIG: the whole game in two notes), then a marimba tumbles up a whole-tone ladder (no ordinary major/minor
# tune, so it does not sound like anything else), ends on a bright ting that lands one step "off" the ladder.
def marimba(freq, dur=0.5, amp=1.0):
    t = T(dur); return amp * (np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.22) + 0.45 * np.sin(2 * np.pi * freq * 3.99 * t) * np.exp(-t / 0.03)
                              + 0.12 * np.sin(2 * np.pi * freq * 9.9 * t) * np.exp(-t / 0.012)) * np.minimum(1, t / 0.002)
start("open"); x = np.zeros(int(2.25 * SR))
# 1. the tape pulled out: clicks that speed up, plus a thin rising whistle
at, gap, k = 0.0, 0.085, 0
while at < 0.42:
    place(x, lp(tick(0.02, 900, 5000, 0.004), 5000) * (1.1 + 0.05 * k), at); place(x, thump(210, 120, 0.04, 0.012) * 0.4, at)
    at += gap; gap = max(0.022, gap * 0.82); k += 1
t = T(0.42); place(x, np.sin(2 * np.pi * np.cumsum(500 + 900 * (t / 0.42) ** 2) / SR) * np.sin(np.pi * t / 0.42) ** 2 * 0.16, 0.0)
# 2. the snap: the tape locks
place(x, lp(tick(0.03, 1200, 7000, 0.006), 7000) * 1.1, 0.46); place(x, thump(380, 190, 0.07, 0.02) * 0.5, 0.46)
# 3. small, then BIG
place(x, ping(2349, 0.16, 0.035, 0.55), 0.6)
tb = T(0.5); fb = 262 + 80 * np.exp(-tb / 0.05)
bomp = (np.sin(2 * np.pi * np.cumsum(fb) / SR) + 0.5 * np.sin(2 * np.pi * np.cumsum(2 * fb) / SR) + 0.25 * np.sin(2 * np.pi * np.cumsum(3 * fb) / SR)) * np.exp(-tb / 0.17) * np.minimum(1, tb / 0.004)
place(x, lp(bomp, 1400) * 0.95, 0.78); place(x, thump(170, 90, 0.12, 0.04) * 0.5, 0.78)
# 4. the marimba tumbles up a whole-tone ladder (D E F# G# A# C D), quickening, the last note rings
ladder = [587.3, 659.3, 740.0, 830.6, 932.3, 1046.5, 1174.7]
at = 1.18
for i, f in enumerate(ladder):
    place(x, marimba(f, 0.6 if i == len(ladder) - 1 else 0.3, 0.4 + 0.04 * i), at); at += 0.115 * (0.9 ** i)
# 5. a bright ting that lands a half step off the ladder, rung together with the last marimba note (there used to be a rising "boing" before it; removed)
place(x, bell(1568.0, 0.6, 0.22, 0.5, ((1, 1), (2.76, 0.4), (5.4, 0.15))), 1.74)
save("open", x)
