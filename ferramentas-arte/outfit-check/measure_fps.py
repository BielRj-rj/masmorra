#!/usr/bin/env python3
"""Frame rate of each outfit alone in the temple, without vsync: from the game's camera and close up, and of the empty scene.

Usage: measure_fps.py [outfit...]
Close the game and other programs that use the GPU first, or every number comes out low.
"""
import argparse
import os
import re
import subprocess

from lineup import command_line, outfits, run_lineup

READING = re.compile(r"^LINEUP FPS (\S+) (\S+) ([\d.]+)", re.M)
VIEW_LABELS = {"game": "câmera do jogo", "torso": "de perto"}


def other_godots():
    if os.name != "posix":
        return []
    found = subprocess.run(["pgrep", "-a", "-x", "godot"], capture_output=True, text=True, check=False)
    return [line for line in found.stdout.splitlines() if "--headless" not in line]  # those draw nothing


def measure(chosen=None):
    """Outfit id ("empty": the scene without a hero) -> view -> frames per second."""
    worn = outfits(chosen)
    if other_godots():
        print("AVISO: há outro Godot aberto (o jogo?) usando a placa de vídeo; os números abaixo saem mais baixos que o real.")
    rates = {}
    for body, view, rate in READING.findall(run_lineup(FPS="1", BODIES=",".join(worn))):
        rates.setdefault(body, {})[view] = float(rate)
    for body, by_view in rates.items():
        print(f"FPS {'cena vazia' if body == 'empty' else body}: " + ", ".join(f"{VIEW_LABELS[view]} {rate:.0f}" for view, rate in by_view.items()))
    return rates


if __name__ == "__main__":
    command_line(argparse.ArgumentParser(description="Mede os quadros por segundo de cada traje."), lambda arguments: bool(measure(arguments.outfits)))
