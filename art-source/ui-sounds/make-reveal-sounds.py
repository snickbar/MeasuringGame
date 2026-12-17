"""Generate the short, band-limited measuring cues stored in sfx/ui."""
from pathlib import Path
import wave

import numpy as np


RATE = 32000
OUTPUT = Path(__file__).resolve().parents[2] / 'sfx/ui'


def save(name, audio, peak):
    audio = audio * (peak / np.max(np.abs(audio)))
    with wave.open(str(OUTPUT / f'reveal-{name}.wav'), 'wb') as out:
        out.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        out.writeframes(np.round(audio * 32767).astype('<i2').tobytes())


def time(seconds):
    return np.arange(round(seconds * RATE)) / RATE


def tap(seconds, pitch, decay, peak, name):
    t = time(seconds)
    phase = 2 * np.pi * np.cumsum(pitch * (1 + .18 * np.exp(-t / .008))) / RATE
    strike = .76 * np.sin(phase) * np.exp(-t / decay)
    strike += .22 * np.sin(phase * 2.37) * np.exp(-t / (decay * .57))
    strike += .08 * np.sin(phase * 3.49) * np.exp(-t / (decay * .31))
    onset = np.sin(np.pi / 2 * np.minimum(1, t / .003))**2
    release = np.sin(np.pi / 2 * np.minimum(1, (t[-1] - t) / .012))**2
    save(name, strike * onset * release, peak)


def swipe(seconds, high, peak, seed, name):
    t = time(seconds)
    u = t / t[-1]
    bins = np.fft.rfftfreq(len(t), 1 / RATE)
    rng = np.random.default_rng(seed)
    # Broad enough to read as air, without a sharp treble edge. A quiet,
    # descending note gives the movement a center on small speakers.
    shape = (bins / high)**2 * np.exp(-((bins / high)**1.7) * 1.7)
    spectrum = np.fft.rfft(rng.normal(0, 1, len(t))) * shape
    brushed = np.fft.irfft(spectrum, n=len(t))
    brushed /= np.percentile(np.abs(brushed), 97)
    phase = 2 * np.pi * np.cumsum(280 + 390 * (1 - u)**1.25) / RATE
    air = (brushed * .52 + np.sin(phase) * .24) * np.sin(np.pi * u**.82)**2
    save(name, air, peak)


tap(.064, 540, .015, .65, 'stack-tap')
tap(.043, 760, .008, .53, 'stack-tick')
swipe(.235, 1060, .49, 19, 'swipe')
swipe(.176, 840, .56, 39, 'wing')
