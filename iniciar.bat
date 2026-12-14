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
if not exist ngrok.exe (
  echo  Baixando o ngrok ^(so na primeira vez^)...
  curl -L -o dados\ngrok.zip https://bin.equinox.io/c/bNyj1mQVY4c/ngrok-v3-stable-windows-amd64.zip
  tar -xf dados\ngrok.zip
  if exist dados\ngrok.zip del dados\ngrok.zip
)
if not exist ngrok.exe (
  echo.
  echo  ATENCAO: o ngrok.exe sumiu ^(o antivirus do Windows costuma apagar ele^).
  echo  Para ter o link fixo de volta: Seguranca do Windows ^> Protecao contra virus ^> Historico de protecao ^> Permitir o ngrok.
  echo  Por enquanto vou usar um link temporario do Cloudflare.
  echo.
  goto cloudflare
)
ngrok.exe config add-authtoken %NGT% >nul
> LINK-DO-JOGO.txt echo https://%NGD%
start "Link publico ngrok (nao feche)" /min ngrok.exe http --url=%NGD% 8080
echo.
echo  #############################################
echo    LINK FIXO PRA MANDAR PRA QUEM VAI JOGAR:
echo    https://%NGD%
echo  #############################################
echo.

:servidor
echo  Para desligar, feche esta janela.
echo.
:inicio
node server.js
if %errorlevel%==42 goto inicio
pause
