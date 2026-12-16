@echo off
title Masmorra Model Studio (nao feche)
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js nao encontrado.
  pause
  exit /b 1
)
node "%~dp0atualizar-godot.mjs"
if not exist "%~dp0ferramentas-arte\model-studio\server.mjs" (
  echo O Model Studio ainda nao foi baixado. Verifique a internet e o token-github.txt.
  pause
  exit /b 1
)
start "" cmd /c "timeout /t 3 >nul & start http://127.0.0.1:8087"
node "%~dp0ferramentas-arte\model-studio\server.mjs"
pause
