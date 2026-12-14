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
set NGT=
set NGD=
if exist ngrok-token.txt set /p NGT=<ngrok-token.txt
if exist ngrok-token.txt.txt set /p NGT=<ngrok-token.txt.txt
if exist ngrok-dominio.txt set /p NGD=<ngrok-dominio.txt
if exist ngrok-dominio.txt.txt set /p NGD=<ngrok-dominio.txt.txt
if defined NGT if defined NGD goto ngrok

:cloudflare
if not exist cloudflared.exe (
  echo  Baixando o Cloudflare Tunnel ^(so na primeira vez^)...
  curl -L -o cloudflared.exe https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
)
if exist dados\tunel.log del dados\tunel.log
start "Link publico (nao feche)" /min cmd /c "cloudflared.exe tunnel --url http://localhost:8080 --no-autoupdate 2> dados\tunel.log"
echo.
echo  Ligando o servidor... o link publico aparece aqui em uns 10 segundos.
goto servidor

:ngrok
if exist dados\tunel.log del dados\tunel.log
set NGD=%NGD:https://=%
set NGD=%NGD:http://=%
set NGD=%NGD:/=%
set NGX=
if exist ngrok.exe set NGX=ngrok.exe
if not defined NGX for /f "delims=" %%i in ('where ngrok 2^>nul') do if not defined NGX set NGX=%%i
if not defined NGX goto semngrok
"%NGX%" config add-authtoken %NGT% >nul
> LINK-DO-JOGO.txt echo https://%NGD%
start "Link publico ngrok (nao feche)" /min "%NGX%" http --url=%NGD% 8080
echo.
echo  #############################################
echo    LINK FIXO PRA MANDAR PRA QUEM VAI JOGAR:
echo    https://%NGD%
echo  #############################################
echo.

goto servidor

:semngrok
echo.
echo  O ngrok nao esta instalado neste PC, entao vou usar um link temporario do Cloudflare.
echo  Para ter o link fixo: abra o Prompt de Comando e rode:  winget install ngrok.ngrok
echo.
goto cloudflare

:servidor
echo  Para desligar, feche esta janela.
echo.
:inicio
node server.js
if %errorlevel%==42 goto inicio
pause
