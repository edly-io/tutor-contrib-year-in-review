"""
Soft, drum-free loops for Year in Review (original, synthesised; see compose.py for the engine).
Usage: python compose_soft.py OUT_DIR
"""

import sys
from pathlib import Path

import numpy as np
from compose import SR, Track, env_adsr, hz, preview, rng, write_wav


def human(t, ms=12):
    """Tiny timing drift so it doesn't sound mechanical."""
    return max(0.0, t + rng.uniform(-ms, ms) / 1000)


def felt_piano(f, dur, vel=1.0):
    """Muted, rounded piano: few harmonics, soft hammer, slow natural decay."""
    n = int(SR * (dur + 2.5))
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k, a in enumerate((1.0, 0.32, 0.12, 0.05, 0.02), start=1):
        if k * f > SR / 2.5:
            break
        detune = 1 + (k - 1) * 0.0007  # slight stretch, like real strings
        out += a * np.sin(2 * np.pi * k * f * detune * t + rng.uniform(0, 6.28)) * np.exp(-t * (0.9 + 0.9 * k))
    attack = np.clip(t / 0.012, 0, 1)
    release = env_adsr(n, 0.0, 0.0, 1.0, 0.9, dur + 0.9)
    return vel * 0.42 * out * attack * release


def music_box(f, dur, vel=1.0):
    """Soft music box / celesta: sine plus a faint high partial, gentle decay."""
    n = int(SR * (dur + 2.5))
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * f * t) + 0.18 * np.sin(2 * np.pi * f * 4.0 * t) * np.exp(-t * 6)
    return vel * 0.22 * tone * np.exp(-t * 1.3) * np.clip(t / 0.006, 0, 1)


def nylon(f, dur, vel=1.0):
    """Soft nylon-string pluck: warmer than the bright pluck, fewer harmonics."""
    n = int(SR * (dur + 2.0))
    t = np.arange(n) / SR
    out = np.zeros(n)
    for k in range(1, 7):
        out += (1 / k**1.8) * np.sin(2 * np.pi * k * f * t + rng.uniform(0, 6.28)) * np.exp(-t * (1.2 + 1.4 * k))
    return vel * 0.45 * out * np.clip(t / 0.006, 0, 1)


def warm_pad(f, dur, vel=1.0):
    """Very soft pad: slow swell in and out, gentle chorus."""
    n = int(SR * (dur + 2.5))
    t = np.arange(n) / SR
    lfo = 1 + 0.0025 * np.sin(2 * np.pi * 0.2 * t)
    out = sum(np.sin(2 * np.pi * f * d * lfo * t + rng.uniform(0, 6.28)) for d in (0.996, 1.0, 1.0035))
    out += 0.25 * np.sin(2 * np.pi * 2 * f * t)
    return vel * 0.07 * out * env_adsr(n, 1.8, 0.0, 1.0, 2.2, dur + 2.2)


def sub(f, dur, vel=1.0):
    """Barely-there round bass note."""
    n = int(SR * (dur + 1.0))
    t = np.arange(n) / SR
    return vel * 0.3 * np.sin(2 * np.pi * f * t) * env_adsr(n, 0.15, 0.0, 1.0, 0.8, dur + 0.8)


# ---------------------------------------------------------------- tracks


def gentle_dawn():
    """D: felt piano arpeggios over a warm pad. C major, 72 bpm. Calm, hopeful."""
    tr = Track(bpm=72, bars=12)
    prog = [[48, 55, 64, 67], [45, 52, 60, 64], [41, 48, 57, 64], [43, 50, 59, 62]]  # Cmaj7-ish, Am7, Fmaj7, G
    arp = [0, 1, 2, 3, 2, 1]  # 6 notes per bar, unhurried
    melody = {
        4: [(0, 76, 2), (2.5, 74, 1.5)],
        5: [(0, 72, 3)],
        6: [(0, 69, 1.5), (2, 72, 2)],
        7: [(0, 71, 2), (2, 74, 2)],
        8: [(0, 79, 2), (2.5, 76, 1.5)],
        9: [(0, 76, 1), (1, 72, 3)],
        10: [(0, 77, 2), (2, 76, 2)],
        11: [(0, 74, 4)],
    }
    for bar in range(12):
        chord = prog[bar % 4]
        for i, idx in enumerate(arp):
            beat = i * (4 / len(arp))
            tr.add(
                human(tr.at(bar, beat)),
                felt_piano(hz(chord[idx] + 12), 1.0, 0.55 + 0.1 * (i == 0)),
                pan=-0.25 + 0.15 * idx,
            )
        for m in chord[1:]:
            tr.add(tr.at(bar), warm_pad(hz(m), tr.bar), pan=0.15)
        tr.add(tr.at(bar), sub(hz(chord[0] - 12 + 12), tr.bar * 0.9, 0.7))
        for beat, m, d in melody.get(bar, []):
            tr.add(human(tr.at(bar, beat)), felt_piano(hz(m), d * tr.beat, 0.6), pan=0.1)
    return tr.render(reverb_mix=0.38, decay=3.4, lowpass_hz=3800)


def quiet_glow():
    """E: slow pad swells and a few music-box notes. D major, 66 bpm. Dreamy, very light."""
    tr = Track(bpm=66, bars=8)
    prog = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64]]  # D, Bm, G, A
    notes = {
        0: [(0, 78, 2), (2, 81, 2)],
        1: [(1, 78, 3)],
        2: [(0, 74, 2), (2, 79, 2)],
        3: [(0, 76, 4)],
        4: [(0, 81, 1.5), (1.5, 83, 0.5), (2, 81, 2)],
        5: [(0, 78, 4)],
        6: [(0, 79, 2), (2, 74, 2)],
        7: [(0.5, 76, 3.5)],
    }
    for bar in range(8):
        chord = prog[bar % 4]
        for m in chord:
            tr.add(tr.at(bar), warm_pad(hz(m), tr.bar, 1.1), pan=-0.2 + 0.1 * (m % 5))
        tr.add(tr.at(bar), sub(hz(chord[0] - 12), tr.bar * 0.95, 0.8))
        for beat, m, d in notes[bar]:
            tr.add(human(tr.at(bar, beat)), music_box(hz(m), d * tr.beat, 0.9), pan=0.2)
            tr.add(human(tr.at(bar, beat + 0.75), 4), music_box(hz(m + 12), 0.5, 0.25), pan=-0.3)  # faint echo
    return tr.render(reverb_mix=0.45, decay=4.0, lowpass_hz=3600)


def warm_pages():
    """F: soft nylon fingerpicking with felt-piano answers. G major, 76 bpm. Warm, friendly."""
    tr = Track(bpm=76, bars=12)
    prog = [[43, 55, 59, 62], [40, 55, 59, 64], [36, 55, 60, 64], [38, 54, 57, 62]]  # G, Em, C, D
    pick = [(0, 0), (0.5, 2), (1, 1), (1.5, 3), (2, 0), (2.5, 2), (3, 1), (3.5, 3)]  # (beat, chord index)
    answers = {
        4: [(2, 79, 1), (3, 78, 1)],
        5: [(0, 76, 3)],
        6: [(2, 76, 1), (3, 74, 1)],
        7: [(0, 74, 3)],
        8: [(2, 83, 1), (3, 81, 1)],
        9: [(0, 79, 3)],
        10: [(2, 79, 1), (3, 76, 1)],
        11: [(0, 78, 2), (2, 74, 2)],
    }
    for bar in range(12):
        chord = prog[bar % 4]
        for beat, idx in pick:
            vel = 0.75 if idx == 0 else 0.5
            tr.add(human(tr.at(bar, beat), 10), nylon(hz(chord[idx]), 0.6, vel), pan=-0.3 + 0.2 * idx)
        for m in chord[1:]:
            tr.add(tr.at(bar), warm_pad(hz(m), tr.bar, 0.8), pan=0.2)
        for beat, m, d in answers.get(bar, []):
            tr.add(human(tr.at(bar, beat)), felt_piano(hz(m), d * tr.beat, 0.55), pan=0.3)
    return tr.render(reverb_mix=0.32, decay=3.0, lowpass_hz=4200)


TRACKS = {"d-gentle-dawn": gentle_dawn, "e-quiet-glow": quiet_glow, "f-warm-pages": warm_pages}

if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name, fn in TRACKS.items():
        loop = fn()
        write_wav(out / f"{name}-loop.wav", loop)
        write_wav(out / f"{name}-preview.wav", preview(loop))
        print(name, f"{len(loop) / SR:.1f}s loop")
