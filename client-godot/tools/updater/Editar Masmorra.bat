@echo off
cd /d "%~dp0"
where node >nul 2>nul && node "%~dp0atualizar-godot.mjs"
start "" "%~dp0Godot_v4.8-stable_win64.exe" -e --path "%~dp0client-godot"
