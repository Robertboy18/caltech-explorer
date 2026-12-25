"""Make public/music from the original downloads (see docs/music-credits.md).

Usage: python3 scripts/prepare_music.py <folder of originals named <id>.mp3|ogg>

A loop is written as half a second of its own end, the whole loop, then half a
second of its own start. The player loops the middle, so whatever padding an MP3
decoder leaves can only move the loop by a few milliseconds, never open a gap.
Needs ffmpeg and numpy. Prints each file's loudness for src/soundtrack/tracks.js.
"""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

RATE = 44100
PAD = RATE // 2
# id: (bpm, bars) of a loop, and encoder delay left at the start of the original.
LOOPS = {
    "cliff-road-chill": (120, 44, 0), "cozy-puzzle-stage-select": (100, 32, 0),
    "cozy-puzzle-in-game-1": (118, 64, 0), "relaxed-village": (116, 44, 1105),
    "cozy-puzzle-title": (95, 24, 0), "road-2-chill": (120, 34, 0),
    "jungle-jumpin": (100, 52, 1105), "summer-resort-theme": (120, 72, 0),
    "happy-pixie-town": (95, 36, 1105), "cozy-puzzle-in-game-3": (108, 56, 0),
    "cozy-puzzle-in-game-2": (90, 48, 0), "late-evening-in-newbie-town": (118, 62, 0),
    "snowy-village": (119, 64, 0),
}
# Pieces with an ending of their own: keep this many seconds, fading the last few.
ENDINGS = {"beach-resort": (127.0, 0), "blueberries": (104 * 240 / 144, 3.33)}
# Passages left out: (from this second, this many seconds), whole bars so the beat
# carries across. Blueberries has a run of high beeps that sounds like an alert.
SKIPS = {"blueberries": (0.906 + 40 * 240 / 144, 24 * 240 / 144)}


def decode(path: Path) -> np.ndarray:
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-map", "0:a", "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)


def encode(samples: np.ndarray, target: Path) -> None:
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-i", "-",
         "-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "5", str(target)],
        input=samples.astype(np.float32).tobytes(), check=True)


def loudness(path: Path) -> float:
    log = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"],
                         capture_output=True, text=True, check=True).stderr
    return float(re.search(r"I:\s+(-?[\d.]+) LUFS", log[log.rindex("Summary:"):]).group(1))


def loop(samples: np.ndarray, bpm: float, bars: int, delay: int) -> tuple[np.ndarray, int]:
    """The padded loop and its length. A source a shade short sets the length."""
    length = min(round(bars * 240 / bpm * RATE), len(samples) - delay)
    body = samples[delay:delay + length]
    return np.concatenate([body[-PAD:], body, body[:PAD]]), length


def skip(samples: np.ndarray, start: float, length: float) -> np.ndarray:
    """Leave a passage out, joining the two sides over 30 ms."""
    at, gone, blend = round(start * RATE), round(length * RATE), round(0.03 * RATE)
    ramp = np.linspace(0, 1, blend)[:, None]
    join = samples[at:at + blend] * (1 - ramp) + samples[at + gone:at + gone + blend] * ramp
    return np.concatenate([samples[:at], join, samples[at + gone + blend:]])


def seam(path: Path, length: int) -> float:
    """How alike the loop's start and its copy after the end came out."""
    out = decode(path).mean(axis=1)
    a, b = out[PAD:PAD + PAD // 2], out[PAD + length:PAD + length + PAD // 2]
    return float(np.dot(a, b) / (np.linalg.norm(a) * np.linalg.norm(b) + 1e-12))


def main(originals: Path) -> None:
    out = Path(__file__).resolve().parent.parent / "public" / "music"
    out.mkdir(parents=True, exist_ok=True)
    for name in [*LOOPS, *ENDINGS]:
        source = next(p for p in originals.iterdir() if p.stem == name)
        samples = decode(source)
        target = out / f"{name}.mp3"
        if name in LOOPS:
            padded, length = loop(samples, *LOOPS[name])
            encode(padded, target)
            facts = f"seconds {length / RATE:.4f} seam {seam(target, length):.3f}"
        else:
            seconds, fade = ENDINGS[name]
            part = samples[:round(seconds * RATE)].copy()
            if name in SKIPS:
                part = skip(part, *SKIPS[name])
            if fade:
                part[-round(fade * RATE):] *= np.linspace(1, 0, round(fade * RATE))[:, None]
            encode(part, target)
            facts = f"seconds {len(part) / RATE:.4f}"
        print(f"{name:28} lufs {loudness(target):6.1f} bytes {target.stat().st_size} {facts}")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
