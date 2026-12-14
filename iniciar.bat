@echo off
chcp 65001 >nul
title Servidor do jogo
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  O Node.js nao esta instalado. Vou instalar agora...
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  echo.
  echo  Pronto! FECHE esta janela e abra o iniciar.bat de novo.
  pause
  exit /b
)
if not exist dados mkdir dados
if not exist cloudflared.exe (
  echo  Baixando o Cloudflare Tunnel ^(so na primeira vez^)...
  curl -L -o cloudflared.exe https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
)
if exist dados\tunel.log del dados\tunel.log
start "Link publico (nao feche)" /min cmd /c "cloudflared.exe tunnel --url http://localhost:8080 --no-autoupdate 2> dados\tunel.log"
echo.
echo  Ligando o servidor... o link publico aparece aqui em uns 10 segundos.
echo  Para desligar, feche esta janela.
echo.
:inicio
node server.js
if %errorlevel%==42 goto inicio
pause
