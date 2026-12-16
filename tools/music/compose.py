"""
Original background loops for Year in Review, synthesised from scratch (sines, FM and noise;
no samples, no third-party material). Each track is a seamless loop: notes that ring past the
end wrap to the start, and the reverb is a circular convolution over the loop.

Usage: python compose.py OUT_DIR
Writes, per track: <name>-loop.wav (one seamless loop, for the app) and
<name>-preview.wav (two loops with a fade-out, to listen to).
"""

import sys
import wave
from pathlib import Path

import numpy as np

SR = 44100
rng = np.random.default_rng(2026)


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def env_adsr(n, a, d, s, r, total):
    """Attack/decay/sustain then release over the last r seconds of `total` (seconds)."""
    t = np.arange(n) / SR
    e = np.ones(n)
    e = np.where(t < a, t / max(a, 1e-4), e)
    dmask = (t >= a) & (t < a + d)
    e = np.where(dmask, 1 - (1 - s) * (t - a) / max(d, 1e-4), e)
    e = np.where(t >= a + d, s, e)
    rel_start = max(total - r, a)
    e = np.where(t >= rel_start, e * np.clip(1 - (t - rel_start) / max(r, 1e-4), 0, 1), e)
    return e


# ---------------------------------------------------------------- instruments (mono)


def pluck(f, dur, vel=1.0):
    """Harp/guitar-like: harmonics that decay faster the higher they are."""
    n = int(SR * (dur + 1.2))
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, 11):
        if k * f > SR / 2.2:
            break
        out += (1 / k**1.3) * np.sin(2 * np.pi * k * f * t + rng.uniform(0, 6.28)) * np.exp(-t * (1.8 + 1.6 * k))
    attack = np.clip(t / 0.003, 0, 1)
    return vel * 0.5 * out * attack


def epiano(f, dur, vel=1.0):
    """Soft electric piano: decaying FM tine plus a gentle tremolo."""
    n = int(SR * (dur + 1.5))
    t = np.arange(n) / SR
    index = 1.4 * np.exp(-t * 3.0) + 0.15
    tone = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * t))
    tine = 0.12 * np.sin(2 * np.pi * f * 7.0 * t) * np.exp(-t * 18)
    amp = np.exp(-t * 0.9) * env_adsr(n, 0.004, 0.0, 1.0, 0.35, dur + 0.35)
    trem = 1 + 0.12 * np.sin(2 * np.pi * 4.2 * t)
    return vel * 0.45 * (tone + tine) * amp * trem


def pad(f, dur, vel=1.0):
    """Warm pad: detuned sines and an octave, slow in, slow out."""
    n = int(SR * (dur + 1.2))
    t = np.arange(n) / SR
    out = sum(np.sin(2 * np.pi * f * d * t + rng.uniform(0, 6.28)) for d in (0.997, 1.0, 1.004))
    out += 0.35 * np.sin(2 * np.pi * 2 * f * 1.002 * t)
    out += 0.2 * np.sin(2 * np.pi * 0.5 * f * t)
    return vel * 0.09 * out * env_adsr(n, 0.9, 0.0, 1.0, 1.1, dur + 1.1)


def bell(f, dur, vel=1.0):
    """Light glassy bell (FM, inharmonic ratio)."""
    n = int(SR * (dur + 2.0))
    t = np.arange(n) / SR
    index = 2.2 * np.exp(-t * 4.0)
    tone = np.sin(2 * np.pi * f * t + index * np.sin(2 * np.pi * f * 3.5 * t))
    amp = np.exp(-t * 1.6) * np.clip(t / 0.002, 0, 1)
    return vel * 0.32 * tone * amp


def marimba(f, dur, vel=1.0):
    n = int(SR * 1.4)
    t = np.arange(n) / SR
    body = np.sin(2 * np.pi * f * t) * np.exp(-t * 5.5)
    over = 0.3 * np.sin(2 * np.pi * f * 3.98 * t) * np.exp(-t * 16)
    click = 0.08 * np.sin(2 * np.pi * f * 9.9 * t) * np.exp(-t * 60)
    return vel * 0.5 * (body + over + click) * np.clip(t / 0.0015, 0, 1)


def bass(f, dur, vel=1.0):
    n = int(SR * (dur + 0.4))
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 3 * f * t)
    return vel * 0.42 * tone * env_adsr(n, 0.008, 0.25, 0.6, 0.2, dur + 0.2) * np.exp(-t * 0.8)


def kick(vel=1.0):
    n = int(SR * 0.45)
    t = np.arange(n) / SR
    freq = 45 + 75 * np.exp(-t * 28)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return vel * 0.55 * np.sin(phase) * np.exp(-t * 9)


def noise_hit(length, decay, tone_hp=True, vel=1.0):
    n = int(SR * length)
    t = np.arange(n) / SR
    x = rng.standard_normal(n)
    if tone_hp:
        x = np.diff(x, prepend=0)  # brighter: shaker / hat
    else:
        x = np.convolve(x, np.ones(6) / 6, mode="same")  # darker: brush / clap body
    return vel * x * np.exp(-t * decay) * np.clip(t / 0.002, 0, 1)


def shaker(vel=1.0):
    return 0.05 * noise_hit(0.12, 38, True, vel)


def hat(vel=1.0):
    return 0.045 * noise_hit(0.08, 70, True, vel)


def brush(vel=1.0):
    return 0.09 * noise_hit(0.25, 16, False, vel)


def clap(vel=1.0):
    out = np.zeros(int(SR * 0.3))
    for i, off in enumerate((0, 0.009, 0.018)):
        hit = noise_hit(0.25, 22 if i == 2 else 90, False, vel)
        s = int(off * SR)
        out[s : s + len(hit)] += hit[: len(out) - s]
    return 0.07 * out


# ---------------------------------------------------------------- arrangement helpers


class Track:
    def __init__(self, bpm, bars, beats_per_bar=4):
        self.beat = 60 / bpm
        self.bar = self.beat * beats_per_bar
        self.loop_n = int(round(self.bar * bars * SR))
        self.buf = np.zeros((self.loop_n + SR * 4, 2))

    def at(self, bar, beat=0.0):
        return bar * self.bar + beat * self.beat

    def add(self, when, sig, pan=0.0, gain=1.0):
        s = int(round(when * SR))
        left = gain * np.cos((pan + 1) * np.pi / 4)
        right = gain * np.sin((pan + 1) * np.pi / 4)
        end = min(s + len(sig), len(self.buf))
        self.buf[s:end, 0] += sig[: end - s] * left
        self.buf[s:end, 1] += sig[: end - s] * right

    def render(self, reverb_mix=0.22, decay=2.2, lowpass_hz=None):
        loop = self.buf[: self.loop_n].copy()
        tail = self.buf[self.loop_n :]
        # Wrap everything that rings past the end back to the start: seamless loop.
        for i in range(0, len(tail), self.loop_n):
            chunk = tail[i : i + self.loop_n]
            loop[: len(chunk)] += chunk
        loop = circular_reverb(loop, reverb_mix, decay)
        if lowpass_hz:
            loop = fft_lowpass(loop, lowpass_hz)
        return master(loop)


def circular_reverb(x, mix, decay):
    n = len(x)
    ir_n = int(SR * decay)
    t = np.arange(ir_n) / SR
    out = np.empty_like(x)
    for ch in range(2):
        ir = rng.standard_normal(ir_n) * np.exp(-t * 6.9 / decay)
        ir = np.convolve(ir, np.ones(8) / 8, mode="same")  # soften the highs
        ir[: int(0.012 * SR)] = 0  # pre-delay
        ir /= np.sqrt(np.sum(ir**2))
        padded = np.zeros(n)
        padded[:ir_n] = ir
        wet = np.real(np.fft.ifft(np.fft.fft(x[:, ch]) * np.fft.fft(padded)))  # circular: wraps
        out[:, ch] = x[:, ch] + mix * wet
    return out


def fft_lowpass(x, cutoff):
    n = len(x)
    freqs = np.fft.rfftfreq(n, 1 / SR)
    gain = 1 / np.sqrt(1 + (freqs / cutoff) ** 4)
    return np.stack([np.fft.irfft(np.fft.rfft(x[:, ch]) * gain, n) for ch in range(2)], axis=1)


def master(x):
    x = x - x.mean(axis=0)
    x = np.tanh(x / (np.max(np.abs(x)) * 0.9) * 1.2) / np.tanh(1.2)  # gentle glue
    rms = np.sqrt(np.mean(x**2))
    x = x * (10 ** (-19 / 20) / rms)  # quiet background level (~ -19 dBFS RMS)
    peak = np.max(np.abs(x))
    if peak > 0.89:
        x *= 0.89 / peak
    return x


def write_wav(path, x):
    data = (np.clip(x, -1, 1) * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def preview(loop):
    two = np.concatenate([loop, loop])
    fade = int(SR * 4)
    two[-fade:] *= np.linspace(1, 0, fade)[:, None]
    fade_in = int(SR * 0.05)
    two[:fade_in] *= np.linspace(0, 1, fade_in)[:, None]
    return two


# ---------------------------------------------------------------- the tracks


def morning_light():
    """A: bright plucked arpeggios, warm pad, bell melody. C major, 100 bpm."""
    tr = Track(bpm=100, bars=16)
    prog = [[60, 64, 67], [59, 62, 67], [57, 60, 64], [57, 60, 65]]  # C  G/B  Am  F
    roots = [48, 43, 45, 41]
    pattern = [0, 1, 2, 3, 2, 1, 2, 3]
    melody = [
        [(0, 76, 1.5), (1.5, 74, 0.5), (2, 72, 2)],
        [(0, 74, 1), (1, 71, 1), (2, 74, 2)],
        [(0, 72, 1.5), (1.5, 76, 0.5), (2, 79, 2)],
        [(0, 77, 1), (1, 76, 1), (2, 72, 2)],
        [(0, 76, 1), (1, 79, 1), (2, 84, 2)],
        [(0, 83, 1), (1, 79, 1), (2, 74, 2)],
        [(0, 76, 1.5), (1.5, 79, 0.5), (2, 81, 2)],
        [(0, 77, 1), (1, 74, 1), (2, 72, 2)],
    ]
    for bar in range(16):
        chord = prog[bar % 4]
        tones = chord + [chord[0] + 12]
        for i, idx in enumerate(pattern):
            vel = 0.9 if i % 2 == 0 else 0.7
            tr.add(tr.at(bar, i * 0.5), pluck(hz(tones[idx]), 0.5, vel), pan=-0.3 + 0.2 * (idx % 2), gain=0.9)
        for m in chord:
            tr.add(tr.at(bar), pad(hz(m - 12), tr.bar), pan=0.2)
        if bar >= 4:
            r = roots[bar % 4]
            tr.add(tr.at(bar, 0), bass(hz(r), 1.4))
            tr.add(tr.at(bar, 2.5), bass(hz(r), 1.2, 0.8))
            tr.add(tr.at(bar, 0), kick(0.8))
            tr.add(tr.at(bar, 2), kick(0.6))
            for e in range(8):
                tr.add(tr.at(bar, e * 0.5), shaker(1.0 if e % 2 else 0.5), pan=0.35)
        if bar >= 8:
            for beat, m, d in melody[bar - 8]:
                tr.add(tr.at(bar, beat), bell(hz(m), d * tr.beat), pan=0.1, gain=0.75)
    return tr.render(reverb_mix=0.25, decay=2.4)


def soft_breeze():
    """B: mellow lo-fi electric piano, round bass, brushed beat. F major, 84 bpm, swung."""
    tr = Track(bpm=84, bars=16)
    prog = [[53, 57, 60, 64], [50, 57, 60, 65], [46, 57, 62, 65], [48, 55, 62, 64]]  # Fmaj7 Dm7 Bbmaj7 Cadd9
    roots = [41, 38, 34, 36]
    swing = lambda e: e * 0.5 + (0.08 if e % 2 else 0.0)  # noqa: E731
    melody = [
        [(0.5, 81, 1), (2, 79, 0.5), (2.5, 77, 1.5)],
        [(1, 76, 1), (2, 77, 2)],
        [(0.5, 77, 0.5), (1, 79, 1), (2.5, 81, 1.5)],
        [(0, 79, 2), (2.5, 76, 1.5)],
        [(0.5, 84, 1), (2, 81, 0.5), (2.5, 79, 1.5)],
        [(1, 77, 1), (2, 81, 2)],
        [(0.5, 82, 0.5), (1, 81, 1), (2.5, 77, 1.5)],
        [(0, 76, 1.5), (2, 77, 2)],
    ]
    for bar in range(16):
        chord = prog[bar % 4]
        for i, m in enumerate(chord):
            tr.add(tr.at(bar, 0 + i * 0.015), epiano(hz(m), 1.4 * tr.beat, 0.8), pan=-0.15 + 0.1 * i)
            tr.add(tr.at(bar, 1.5 + 0.08 + i * 0.015), epiano(hz(m), 2.2 * tr.beat, 0.55), pan=-0.15 + 0.1 * i)
        if bar >= 2:
            r = roots[bar % 4]
            tr.add(tr.at(bar, 0), bass(hz(r), 1.6 * tr.beat))
            tr.add(tr.at(bar, 2.58), bass(hz(r + 7 if bar % 4 != 2 else r + 12), 1.0 * tr.beat, 0.7))
            tr.add(tr.at(bar, 0), kick(0.75))
            tr.add(tr.at(bar, 2.58), kick(0.55))
            tr.add(tr.at(bar, 1), brush(0.8), pan=0.1)
            tr.add(tr.at(bar, 3), brush(0.8), pan=0.1)
            for e in range(8):
                tr.add(tr.at(bar, swing(e)), hat(0.9 if e % 2 == 0 else 0.55), pan=0.4)
        if bar >= 8:
            for beat, m, d in melody[bar - 8]:
                tr.add(tr.at(bar, beat), epiano(hz(m), d * tr.beat, 0.7), pan=0.25, gain=0.8)
    return tr.render(reverb_mix=0.3, decay=2.8, lowpass_hz=5200)


def sparkle():
    """C: playful marimba ostinato, celesta bells, claps. G major, 112 bpm."""
    tr = Track(bpm=112, bars=16)
    prog = [[55, 59, 62], [52, 55, 59], [52, 55, 60], [54, 57, 62]]  # G Em C D
    roots = [43, 40, 36, 38]
    pattern = [0, 2, 1, 3, 2, 1, 3, 2]
    melody = [
        [(0, 83, 1), (1, 81, 0.5), (1.5, 79, 2.5)],
        [(0, 79, 1), (1, 83, 1), (2, 86, 2)],
        [(0, 84, 1), (1, 83, 0.5), (1.5, 79, 2.5)],
        [(0, 81, 1), (1, 78, 1), (2, 74, 2)],
        [(0, 83, 0.5), (0.5, 86, 0.5), (1, 91, 3)],
        [(0, 88, 1), (1, 86, 1), (2, 83, 2)],
        [(0, 84, 1), (1, 88, 1), (2, 91, 2)],
        [(0, 90, 1), (1, 86, 1), (2, 81, 2)],
    ]
    for bar in range(16):
        chord = prog[bar % 4]
        tones = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[0] + 24]
        for i, idx in enumerate(pattern):
            tr.add(
                tr.at(bar, i * 0.5),
                marimba(hz(tones[idx]), 0.5, 0.95 if i % 2 == 0 else 0.7),
                pan=0.25 if idx % 2 else -0.25,
            )
        for m in chord:
            tr.add(tr.at(bar), pad(hz(m), tr.bar, 0.8), pan=0.0)
        if bar >= 4:
            r = roots[bar % 4]
            for beat in (0, 1.5, 2, 3.5):
                tr.add(tr.at(bar, beat), pluck(hz(r), 0.4, 0.9 if beat in (0, 2) else 0.6), gain=1.1)
            tr.add(tr.at(bar, 0), kick(0.7))
            tr.add(tr.at(bar, 2), kick(0.6))
            tr.add(tr.at(bar, 1), clap(0.8), pan=-0.1)
            tr.add(tr.at(bar, 3), clap(0.8), pan=-0.1)
            for e in range(16):
                tr.add(tr.at(bar, e * 0.25), shaker(0.8 if e % 2 else 0.35), pan=0.4)
        if bar >= 8:
            for beat, m, d in melody[bar - 8]:
                tr.add(tr.at(bar, beat), bell(hz(m), d * tr.beat, 0.9), pan=-0.1, gain=0.7)
    return tr.render(reverb_mix=0.2, decay=1.8)


TRACKS = {
    "a-morning-light": morning_light,
    "b-soft-breeze": soft_breeze,
    "c-sparkle": sparkle,
}

if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name, fn in TRACKS.items():
        loop = fn()
        write_wav(out / f"{name}-loop.wav", loop)
        write_wav(out / f"{name}-preview.wav", preview(loop))
        print(name, f"{len(loop) / SR:.1f}s loop")
