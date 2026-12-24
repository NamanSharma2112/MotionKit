"""Contact sounds for the film, synthesised here: no samples, no music.
Every transient sits on the frame where the picture makes contact."""
import sys, wave
import numpy as np

SR, SECONDS = 48000, 10
rng = np.random.default_rng(4)
mix = np.zeros((SR * SECONDS, 2))

def env(n, attack, decay):
    t = np.arange(n) / SR
    return np.minimum(1, t / attack) * np.exp(-t / decay)

def noise(n, lo, hi):
    f = np.fft.rfft(rng.standard_normal(n)); hz = np.fft.rfftfreq(n, 1 / SR)
    f *= 1 / (1 + (lo / np.maximum(hz, 1)) ** 4) / (1 + (hz / hi) ** 4)
    x = np.fft.irfft(f, n)
    return x / np.abs(x).max()

def tone(n, hz, bend=0.0, drop=0.02):
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(hz * (1 + bend * np.exp(-t / drop))) / SR)

def put(at, x, gain, pan=0.0):
    i = round(at * SR); x = x[: len(mix) - i]
    a = (pan + 1) * np.pi / 4
    mix[i : i + len(x)] += np.outer(x * gain, [np.cos(a) * 1.414, np.sin(a) * 1.414])

def thock(at, hz, gain, pan):
    """A deep mechanical key bottoming out."""
    n = int(0.22 * SR)
    put(at, tone(n, hz, 0.7, 0.012) * env(n, 0.0008, 0.038) + 0.42 * noise(n, 700, 3800) * env(n, 0.0004, 0.009) + 0.3 * tone(n, hz * 3.1) * env(n, 0.0006, 0.014), gain, pan)

def tap(at, hz, gain, pan, decay=0.012):
    n = int(0.12 * SR)
    put(at, tone(n, hz, 0.3, 0.004) * env(n, 0.0004, decay) + 0.5 * noise(n, 1200, 6500) * env(n, 0.0003, 0.004), gain, pan)

def ring(at, gain, pan):
    n = int(0.7 * SR)
    put(at, sum(a * tone(n, f) * env(n, 0.0006, d) for f, a, d in [(3120, 1, 0.16), (5230, 0.55, 0.1), (7410, 0.3, 0.06)]) + 0.5 * noise(n, 2500, 9000) * env(n, 0.0003, 0.004), gain, pan)

def air(at, length, gain, pan):
    """Soft movement of air under the big camera moves."""
    n = int(length * SR); u = np.linspace(0, 1, n)
    put(at, noise(n, 160, 900) * np.sin(np.pi * u) ** 2, gain, pan)

# Opening: three keys.
thock(0.66, 128, 0.42, -0.1); thock(0.82, 136, 0.42, 0.15); thock(1.0, 96, 0.85, 0.3)
tap(1.3, 900, 0.1, 0.2)
air(1.05, 0.8, 0.075, 0.1)
# The wall: dice, then the coin.
for at, g, p in [(2.253, 0.2, 0.5), (2.303, 0.17, 0.55), (2.475, 0.08, 0.5), (2.553, 0.14, 0.7)]: tap(at, 620 + 260 * p, g, p, 0.016)
ring(2.5, 0.075, 0.25); ring(2.775, 0.03, 0.25)
air(3.5, 0.6, 0.06, 0.1)
# Tuning: a detent every few units of depth, spaced like the drag itself.
ease = lambda u: 4 * u**3 if u < 0.5 else 1 - (-2 * u + 2) ** 3 / 2
tap(4.6, 1100, 0.1, 0.4)
grid = np.linspace(0, 1, 2000); value = 26 + 34 * np.array([ease(u) for u in grid])
for v in range(30, 60, 5): tap(4.6 + 0.58 * grid[np.argmax(value >= v)], 1500 + v * 14, 0.055, 0.35 + v / 200, 0.006)
tap(5.3, 850, 0.09, 0.5)
# Copy, and the line seating in the file.
tap(5.92, 1250, 0.3, 0.3); tap(5.99, 1700, 0.1, 0.3, 0.007)
thock(6.5, 190, 0.34, 0.5); tap(6.5, 1500, 0.14, 0.5)
thock(6.95, 96, 0.5, 0.1)
# The key becomes the mark: quiet, two layers arriving, then the landing.
tap(8.02, 420, 0.1, -0.05, 0.02); tap(8.13, 520, 0.11, 0.05, 0.02)
thock(8.3, 78, 1.0, 0.0)
n = int(1.5 * SR)
put(8.42, sum(a * tone(n, f) * env(n, 0.03, d) for f, a, d in [(311.1, 1, 0.42), (466.2, 0.6, 0.36), (622.3, 0.35, 0.3)]), 0.05, 0.0)

fade = int(0.25 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix *= 0.7 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).round().astype("<i2").tobytes())
