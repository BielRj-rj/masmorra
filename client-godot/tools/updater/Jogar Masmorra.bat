@echo off
title Masmorra - Godot
cd /d "%~dp0"
set PROJ=%~dp0client-godot
set IMPORTAR=
where node >nul 2>nul
if errorlevel 1 (
  echo Node nao encontrado: abrindo sem procurar atualizacao.
) else (
  node "%~dp0atualizar-godot.mjs"
  if errorlevel 10 set IMPORTAR=1
)
if not exist "%PROJ%\project.godot" (
  echo O jogo ainda nao foi baixado. Verifique a internet e o token-github.txt.
  pause
  exit /b 1
)
if not exist "%PROJ%\.godot\imported" set IMPORTAR=1
if defined IMPORTAR (
  echo Preparando os arquivos novos do jogo, aguarde...
  start "" /wait "%~dp0Godot_v4.8-stable_win64.exe" --headless --path "%PROJ%" --import
)
start "" "%~dp0Godot_v4.8-stable_win64.exe" --path "%PROJ%"
