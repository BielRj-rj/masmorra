"""Runs the Godot line-up scene (client-godot/tools/style_lab/style_lineup.tscn) for the outfit tools."""
import json
import os
import pathlib
import re
import shutil
import subprocess
import tempfile

REPO = pathlib.Path(__file__).resolve().parents[2]
CLIENT = REPO / "client-godot"
OUTPUT = pathlib.Path(__file__).resolve().parent / "output"
LINEUP_SCENE = "res://tools/style_lab/style_lineup.tscn"
IMPORT_TIMEOUT = 3600
SCENE_TIMEOUT = 900
SCRIPT_PROBLEM = re.compile(r"SCRIPT ERROR|Parse Error|Failed to load script|Invalid array format")


class ToolError(Exception):
    """Something the person running the tool has to fix; the message says what."""


def godot_binary():
    godot = os.environ.get("GODOT", "godot")
    if not shutil.which(godot):
        raise ToolError("Godot não encontrado. Instale o Godot 4.8 e deixe `godot` no PATH, ou use GODOT=/caminho/do/godot.")
    return godot


def require_screen():
    if os.name == "posix" and not (os.environ.get("DISPLAY") or os.environ.get("WAYLAND_DISPLAY")):
        raise ToolError("Esta ferramenta desenha de verdade e precisa de uma tela: defina DISPLAY (ex.: DISPLAY=:1) ou WAYLAND_DISPLAY.")


def import_assets_once():
    """A clean clone has no import cache, and scenes cannot load without it."""
    if (CLIENT / ".godot" / "imported").is_dir():
        return
    print("Primeira vez neste clone: importando os assets do Godot (alguns minutos)...", flush=True)
    subprocess.run([godot_binary(), "--headless", "--path", str(CLIENT), "--import"], capture_output=True, timeout=IMPORT_TIMEOUT, check=False)


def run_scene(scene, variables=None, headless=False, timeout=SCENE_TIMEOUT):
    """Runs a scene until it quits. The player's saved settings stay untouched: Godot gets a temporary user folder."""
    if not headless:
        require_screen()
    import_assets_once()
    command = [godot_binary(), *(["--headless"] if headless else []), "--path", str(CLIENT), scene]
    with tempfile.TemporaryDirectory(prefix="outfit-check-") as user_data:
        environment = {**os.environ, "XDG_DATA_HOME": user_data, "APPDATA": user_data, **(variables or {})}
        try:
            done = subprocess.run(command, env=environment, capture_output=True, text=True, errors="replace", timeout=timeout, check=False)
        except subprocess.TimeoutExpired as late:
            raise ToolError(f"{scene} não terminou em {timeout} s.") from late
    return done.returncode, done.stdout + done.stderr


def run_lineup(**variables):
    code, log = run_scene(LINEUP_SCENE, {name: str(value) for name, value in variables.items() if value}, headless="LIST" in variables)
    problems = [line.strip() for line in log.splitlines() if SCRIPT_PROBLEM.search(line)]
    if code != 0 or problems:
        raise ToolError("A cena dos trajes falhou no Godot:\n  " + "\n  ".join(problems[:8] or log.splitlines()[-8:]))
    return log


def outfits(chosen=None):
    """Outfit id -> {name, clothes, hair, rigid}, as PlayerBody.PLANAR_OUTFITS has them; only the chosen ids when given."""
    log = run_lineup(LIST="1")
    listed = json.loads(next(line for line in log.splitlines() if line.startswith("LINEUP OUTFITS ")).removeprefix("LINEUP OUTFITS "))
    unknown = set(chosen or []) - set(listed)
    if unknown:
        raise ToolError(f"Traje desconhecido: {', '.join(sorted(unknown))}. Existem: {', '.join(listed)}.")
    return {outfit: look for outfit, look in listed.items() if not chosen or outfit in chosen}


def emptied(folder):
    """The folder, without the pictures of an earlier run (they could pass for this one's)."""
    folder.mkdir(parents=True, exist_ok=True)
    for picture in folder.glob("*.png"):
        picture.unlink()
    return folder


def image_libraries():
    try:
        import numpy
        import PIL.Image
        import scipy.ndimage
    except ImportError as missing:
        raise ToolError(f"Falta a biblioteca Python `{missing.name}`. Instale com:\n"
                        f"  python3 -m venv {OUTPUT.parent / 'venv'}\n"
                        f"  {OUTPUT.parent / 'venv/bin/pip'} install -r {OUTPUT.parent / 'requirements.txt'}\n"
                        f"e rode a ferramenta com {OUTPUT.parent / 'venv/bin/python'}.") from missing
    return numpy, PIL.Image, scipy.ndimage


def command_line(parser, run):
    """Runs a tool's main part; exit code 0 passed, 1 failed, 2 could not run."""
    parser.add_argument("outfits", nargs="*", help="ids de PlayerBody.PLANAR_OUTFITS (padrão: todos)")
    arguments = parser.parse_args()
    try:
        raise SystemExit(0 if run(arguments) else 1)
    except ToolError as error:
        print(f"ERRO: {error}")
        raise SystemExit(2) from error
