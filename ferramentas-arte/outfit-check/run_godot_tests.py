#!/usr/bin/env python3
"""Runs the client's tests (client-godot/tests/verify_*.tscn) one by one and sums up.

Usage: run_godot_tests.py [test name...]
Those that talk to the server only run when one answers on localhost:8085 (PORT=8085 node server.js).
"""
import argparse
import re
import time
import urllib.error
import urllib.request

from lineup import CLIENT, ToolError, run_scene

NETWORK_TESTS = {"verify_net", "verify_save_net"}
SERVER = "http://localhost:8085/api/ping"
TEST_TIMEOUT = 300
FAULT = re.compile(r"FAILED|SCRIPT ERROR|Parse Error|FAIL ")


def server_answers():
    try:
        with urllib.request.urlopen(SERVER, timeout=2) as answer:
            return answer.status == 200
    except (urllib.error.URLError, OSError):
        return False


def run_tests(chosen=None):
    """Test name -> "OK", "FALHOU" or "NÃO RODOU"."""
    names = sorted(path.stem for path in (CLIENT / "tests").glob("verify_*.tscn"))
    unknown = set(chosen or []) - set(names)
    if unknown:
        raise ToolError(f"Teste desconhecido: {', '.join(sorted(unknown))}.")
    results = {}
    for name in chosen or names:
        if name in NETWORK_TESTS and not server_answers():
            results[name] = "NÃO RODOU"
            print(f"TESTE {name}: NÃO RODOU (precisa do servidor em localhost:8085)", flush=True)
            continue
        started = time.monotonic()
        try:
            code, log = run_scene(f"res://tests/{name}.tscn", timeout=TEST_TIMEOUT)
        except ToolError as late:
            code, log = 1, f"FAILED: {late}"
        faults = [line.strip() for line in log.splitlines() if FAULT.search(line)]
        results[name] = "FALHOU" if code != 0 or any("SCRIPT ERROR" in fault for fault in faults) else "OK"
        print(f"TESTE {name}: {results[name]} ({time.monotonic() - started:.0f} s)", flush=True)
        if results[name] != "OK":
            print("\n".join(f"    {fault}" for fault in faults[:8] or log.splitlines()[-5:]))
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Roda os testes do cliente Godot.")
    parser.add_argument("tests", nargs="*")
    try:
        raise SystemExit(1 if "FALHOU" in run_tests(parser.parse_args().tests).values() else 0)
    except ToolError as error:
        print(f"ERRO: {error}")
        raise SystemExit(2) from error
