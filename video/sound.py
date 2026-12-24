"""Contact sounds for the film, synthesised here: no samples, no music.
Every transient sits on the frame where the picture makes contact."""
import sys, wave
import numpy as np

SR, SECONDS = 48000, 16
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
# The wall: coin and dice landing.
for at, g, p in [(2.028, 0.14, 0.5), (2.078, 0.12, 0.55), (2.483, 0.1, 0.7)]: tap(at, 620 + 260 * p, g, p, 0.016)
ring(1.97, 0.05, 0.25)
# The tour: a breath of air per move, then whatever the component does.
stop = lambda i: 2.75 + i
for i in range(9): air(stop(i) - 0.02, 0.46, 0.05, 0.15 if i % 2 else -0.05)
thock(stop(0) + 0.42, 70, 0.22, 0.2)
ring(stop(1) + 0.78, 0.1, 0.25); ring(stop(1) + 0.9355, 0.035, 0.25)
for k, f in enumerate([990, 1180, 1480]): tap(stop(2) + 0.4 + k * 0.13, f, 0.045, 0.1 + k * 0.2, 0.02)
for k in range(4): tap(stop(3) + 0.36 + k * 0.15, 760 - k * 30, 0.06, -0.1 + k * 0.15, 0.008)
tap(stop(4) + 0.24, 700, 0.08, 0.2); thock(stop(4) + 0.74, 210, 0.16, 0.25)
tap(stop(5) + 0.2, 520, 0.12, 0.2, 0.03); tap(stop(5) + 0.58, 690, 0.12, 0.2, 0.03)
for k in range(3): tap(stop(6) + 0.3 + k * 0.07, 480 + k * 140, 0.11, 0.25, 0.016)
for at, g, p in [(0.598, 0.3, 0.2), (0.648, 0.26, 0.35), (0.766, 0.1, 0.25)]: tap(stop(7) + at, 600 + 260 * p, g, p, 0.018)
# Copy, and the line seating in the file.
tap(11.85, 1250, 0.3, 0.3); tap(11.92, 1700, 0.1, 0.3, 0.007)
thock(12.4, 190, 0.34, 0.5); tap(12.4, 1500, 0.14, 0.5)
thock(12.7, 96, 0.5, 0.1)
# The key becomes the mark: quiet, two layers arriving, then the landing.
tap(13.62, 420, 0.1, -0.05, 0.02); tap(13.73, 520, 0.11, 0.05, 0.02)
thock(13.9, 78, 1.0, 0.0)
n = int(1.8 * SR)
put(14.02, sum(a * tone(n, f) * env(n, 0.03, d) for f, a, d in [(311.1, 1, 0.42), (466.2, 0.6, 0.36), (622.3, 0.35, 0.3)]), 0.05, 0.0)

fade = int(0.25 * SR); mix[-fade:] *= np.linspace(1, 0, fade)[:, None]
mix *= 0.7 / np.abs(mix).max()
with wave.open(sys.argv[1], "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).round().astype("<i2").tobytes())
