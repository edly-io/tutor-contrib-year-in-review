"""
Ten soft loops in the spirit of "warm_pages" (F), slightly faster (80-88 bpm): same gentle palette
(nylon, felt piano, music box, warm pad, round bass), no drums; each varies key, progression,
picking pattern, lead instrument and melody. Original, synthesised (see compose.py).
Usage: python compose_more.py OUT_DIR
"""

import sys
from pathlib import Path

import numpy as np
from compose import SR, Track, hz, preview, write_wav
from compose_soft import felt_piano, human, music_box, nylon, sub, warm_pad

MAJOR = [0, 2, 4, 5, 7, 9, 11]
PROGRESSIONS = {  # scale degrees (0-based) of the major key
    "I-vi-IV-V": [0, 5, 3, 4],
    "I-V-vi-IV": [0, 4, 5, 3],
    "vi-IV-I-V": [5, 3, 0, 4],
    "I-IV-vi-V": [0, 3, 5, 4],
    "I-iii-IV-V": [0, 2, 3, 4],
    "IV-I-V-vi": [3, 0, 4, 5],
}
PATTERNS = {  # (beat, chord tone index)
    "travis": [(0, 0), (0.5, 2), (1, 1), (1.5, 3), (2, 0), (2.5, 2), (3, 1), (3.5, 3)],
    "rolling": [(0, 0), (0.5, 1), (1, 2), (1.5, 3), (2, 2), (2.5, 1), (3, 2), (3.5, 3)],
    "waltzy": [(0, 0), (1, 2), (1.5, 3), (2, 1), (3, 2), (3.5, 3)],
    "sparse": [(0, 0), (1, 2), (2, 1), (2.5, 3), (3, 2)],
}


def scale_note(key_root, step):
    octave, idx = divmod(step, 7)
    return key_root + MAJOR[idx] + 12 * octave


def chord_of(key_root, degree):
    """Low root, then 3rd, 5th and octave of a diatonic degree."""
    return [scale_note(key_root, degree) - 12] + [scale_note(key_root, degree + s) for s in (2, 4, 7)]


def make(seed, key_root, bpm, prog, pattern, lead, pad_level=0.8, bars=12):
    rnd = np.random.default_rng(seed)
    tr = Track(bpm=bpm, bars=bars)
    leads = {"felt": felt_piano, "box": music_box, "nylon": nylon}
    for bar in range(bars):
        deg = PROGRESSIONS[prog][bar % 4]
        chord = chord_of(key_root, deg)
        for beat, idx in PATTERNS[pattern]:
            vel = 0.72 if idx == 0 else 0.48
            tr.add(human(tr.at(bar, beat), 10), nylon(hz(chord[idx]), 0.6, vel), pan=-0.3 + 0.2 * idx)
        for m in chord[1:]:
            tr.add(tr.at(bar), warm_pad(hz(m), tr.bar, pad_level), pan=0.2)
        tr.add(tr.at(bar), sub(hz(chord[0] - 12), tr.bar * 0.9, 0.55))
        if bar >= 4:  # melody: chord tones on strong beats, a step in between
            top = 7 + deg
            play = leads[lead]
            if rnd.random() < 0.55:
                first = int(rnd.choice([top, top + 2, top + 4]))
                second = first + int(rnd.choice([-1, 1, 2, -2]))
                tr.add(human(tr.at(bar, 0)), play(hz(scale_note(key_root, first)), 1.5 * tr.beat, 0.55), pan=0.3)
                tr.add(human(tr.at(bar, 2)), play(hz(scale_note(key_root, second)), 1.8 * tr.beat, 0.5), pan=0.3)
            else:
                step = int(rnd.choice([top, top + 2, top + 4, top + 1]))
                tr.add(human(tr.at(bar, 1)), play(hz(scale_note(key_root, step)), 2.5 * tr.beat, 0.55), pan=0.3)
    return tr.render(reverb_mix=0.32, decay=3.0, lowpass_hz=4200)


# name: (seed, key root MIDI, bpm, progression, pattern, lead instrument, pad level)
TRACKS = {
    "g01-sunny-desk": (101, 60, 82, "I-V-vi-IV", "travis", "felt", 0.8),  # C major
    "g02-open-notebook": (102, 62, 84, "I-vi-IV-V", "rolling", "box", 0.7),  # D major
    "g03-garden-path": (103, 65, 80, "IV-I-V-vi", "travis", "felt", 0.9),  # F major
    "g04-bright-margins": (104, 57, 86, "I-IV-vi-V", "rolling", "felt", 0.7),  # A major
    "g05-small-wins": (105, 64, 84, "I-iii-IV-V", "waltzy", "box", 0.8),  # E major
    "g06-tea-break": (106, 55, 80, "vi-IV-I-V", "sparse", "felt", 1.0),  # G major
    "g07-next-chapter": (107, 58, 88, "I-V-vi-IV", "travis", "nylon", 0.7),  # Bb major
    "g08-kind-words": (108, 63, 82, "I-vi-IV-V", "sparse", "box", 0.9),  # Eb major
    "g09-easy-steps": (109, 60, 86, "IV-I-V-vi", "rolling", "nylon", 0.8),  # C major
    "g10-golden-hour": (110, 62, 80, "I-iii-IV-V", "waltzy", "felt", 1.0),  # D major
}

if __name__ == "__main__":
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    for name, args in TRACKS.items():
        loop = make(*args)
        write_wav(out / f"{name}-loop.wav", loop)
        write_wav(out / f"{name}-preview.wav", preview(loop))
        print(name, f"{args[2]} bpm, {len(loop) / SR:.1f}s loop")
