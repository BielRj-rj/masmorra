#!/usr/bin/env python3
"""Validates the outfits in one go: pieces, Godot tests, skin, side-by-side sheets and frame rate, then a summary.

Usage: validate_outfits.py [outfit...] [--output <folder>] [--quick]
--quick runs only the outfits' own test instead of all of them.
"""
import argparse
import pathlib

import check_pieces
import check_skin
import compare_outfits
import measure_fps
import run_godot_tests
from lineup import OUTPUT, command_line, image_libraries, outfits, require_screen

OUTFIT_TEST = "verify_hero_outfits"


def title(text):
    print(f"\n== {text} ==", flush=True)


def validate(arguments):
    image_libraries()  # before the long steps, not after them
    require_screen()
    worn = outfits(arguments.outfits)
    title("Peças")
    pieces = check_pieces.check(worn)
    title("Testes do Godot")
    tests = run_godot_tests.run_tests([OUTFIT_TEST] if arguments.quick else None)
    title("Pele")
    skin = check_skin.check(worn, arguments.output / "skin")
    title("Comparativo")
    sheets = compare_outfits.compare(worn, arguments.output / "comparison")
    title("FPS")
    rates = measure_fps.measure(worn)

    title("Resumo")
    for outfit, look in worn.items():
        verdict = "OK" if not pieces[outfit] and not skin[outfit] else "FALHOU"
        print(f"{verdict:7} {look['name']} ({outfit}): {len(pieces[outfit])} problemas nas peças, {len(skin[outfit])} manchas de pele, "
              f"{rates[outfit]['game']:.0f} FPS na câmera do jogo, {rates[outfit]['torso']:.0f} de perto")
    failed = [name for name, result in tests.items() if result == "FALHOU"]
    skipped = [name for name, result in tests.items() if result == "NÃO RODOU"]
    print(f"{'FALHOU' if failed else 'OK':7} testes do Godot: {len(tests) - len(failed) - len(skipped)} passaram"
          + (f", falharam: {', '.join(failed)}" if failed else "") + (f", não rodaram: {', '.join(skipped)}" if skipped else ""))
    print(f"Olhe as folhas antes de aprovar: {sheets[0].parent}")
    return not failed and not any(pieces.values()) and not any(skin.values())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Valida os trajes de uma vez.")
    parser.add_argument("--output", type=pathlib.Path, default=OUTPUT, help="pasta das fotos e folhas")
    parser.add_argument("--quick", action="store_true", help="só o teste dos trajes, em vez de todos")
    command_line(parser, validate)
