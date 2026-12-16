"""Renders every art style x world pair of the Style Lab into the 3D style guide (docs/visao/guia-3d/).

Each pair is a 4 s clip recorded by Godot's movie writer (client-godot/tools/style_lab/style_lab.tscn), encoded
as H.264 MP4 with a WebP poster. Each style also gets a character lineup still.

    python3 ferramentas-arte/style-lab/build_guide.py            # everything
    python3 ferramentas-arte/style-lab/build_guide.py cel noir   # only these styles
    python3 ferramentas-arte/style-lab/build_guide.py city_night --no-lineup   # one world, no lineup stills
"""
import os
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
GAME = REPO / "client-godot"
MEDIA = REPO / "docs/visao/guia-3d/media"
STYLES = ["realistic", "cel", "anime", "cartoon", "flat", "pixel", "painted", "noir", "classic_mmo"]
THEMES = ["village", "city_day", "city_night"]
POSTER_FRAME = 75
PARALLEL_RENDERS = 3


def record(style, theme, shot, frames_dir):
    command = ["godot", "--path", str(GAME), "--write-movie", str(frames_dir / "f.png"), "--fixed-fps", "30",
               "--resolution", "1280x720", "res://tools/style_lab/style_lab.tscn", "--", f"--style={style}", f"--theme={theme}"]
    if shot:
        command.append(f"--shot={shot}")
    # A throwaway user data dir keeps the game's own settings and saves untouched by the autoloads.
    environment = {**os.environ, "XDG_DATA_HOME": str(frames_dir / "user")}
    result = subprocess.run(command, capture_output=True, text=True, timeout=300, env=environment)
    frames = sorted(frames_dir.glob("f*.png"))
    if result.returncode != 0 or "SCRIPT ERROR" in result.stdout + result.stderr or len(frames) < 20:
        raise RuntimeError(f"{style}/{theme}: render failed\n{result.stderr[-2000:]}")
    return frames


def ffmpeg(*arguments):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *arguments], check=True)


def render_clip(style, theme):
    out = MEDIA / style
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        frames = record(style, theme, None, Path(temp))
        pixel = style == "pixel"
        scale = "scale=960:540:flags=" + ("neighbor" if pixel else "lanczos")
        ffmpeg("-framerate", "30", "-i", str(Path(temp) / "f%08d.png"), "-vf", scale, "-c:v", "libx264", "-preset", "slow",
               "-crf", "22" if pixel else "24", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(out / f"{theme}.mp4"))
        ffmpeg("-i", str(frames[min(POSTER_FRAME, len(frames) - 1)]), "-vf", scale, "-quality", "82", str(out / f"{theme}.webp"))
    return f"{style}/{theme}"


def render_lineup(style):
    out = MEDIA / style
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        frames = record(style, "studio", "lineup", Path(temp))
        ffmpeg("-i", str(frames[-1]), "-vf", "crop=1100:560:90:120", "-quality", "86", str(out / "lineup.webp"))
    return f"{style}/lineup"


def main():
    styles = [name for name in sys.argv[1:] if name in STYLES] or STYLES
    themes = [name for name in sys.argv[1:] if name in THEMES] or THEMES
    lineups = "--no-lineup" not in sys.argv
    jobs = [(render_clip, (style, theme)) for style in styles for theme in themes] + [(render_lineup, (style,)) for style in styles if lineups]
    with ThreadPoolExecutor(PARALLEL_RENDERS) as pool:
        for done in pool.map(lambda job: job[0](*job[1]), jobs):
            print("ok", done, flush=True)


if __name__ == "__main__":
    main()
