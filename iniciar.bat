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
set GITHUB_BRANCH=
if exist ramo.txt set /p GITHUB_BRANCH=<ramo.txt
if defined GITHUB_BRANCH echo  Versao de teste do GitHub: %GITHUB_BRANCH%  ^(apague o ramo.txt pra voltar ao jogo normal^)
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
rem So serve o ngrok versao 3 (a versao 2 nao aceita o link fixo e quebra com a config nova)
if exist ngrok.exe call :testngrok "%CD%\ngrok.exe"
if not defined NGX if exist "%LOCALAPPDATA%\Microsoft\WinGet\Links\ngrok.exe" call :testngrok "%LOCALAPPDATA%\Microsoft\WinGet\Links\ngrok.exe"
if not defined NGX for /f "delims=" %%i in ('where ngrok 2^>nul') do if not defined NGX call :testngrok "%%i"
if not defined NGX goto semngrok
"%NGX%" config add-authtoken %NGT% >nul
if exist dados\ngrok.log del dados\ngrok.log
start "Link publico ngrok (nao feche)" /min cmd /c ""%NGX%" http --domain=%NGD% 8080 --log=stdout > dados\ngrok.log 2>&1"
echo  Conectando o ngrok...
timeout /t 8 /nobreak >nul
curl -s http://127.0.0.1:4040/api/tunnels | find "public_url" >nul
if errorlevel 1 goto ngrokfalhou
> LINK-DO-JOGO.txt echo https://%NGD%
echo.
echo  #############################################
echo    LINK FIXO PRA MANDAR PRA QUEM VAI JOGAR:
echo    https://%NGD%
echo  #############################################
echo.

goto servidor

:ngrokfalhou
echo.
echo  O ngrok nao conseguiu conectar ^(detalhes em dados\ngrok.log^).
echo  Vou usar um link temporario do Cloudflare.
echo.
goto cloudflare

:semngrok
echo.
echo  O ngrok 3 nao esta instalado neste PC ^(ou so tem a versao antiga^), entao vou usar um link temporario do Cloudflare.
echo  Para ter o link fixo: abra o Prompt de Comando e rode:  winget install ngrok.ngrok
echo  ^(se ja tiver, rode:  winget upgrade ngrok.ngrok^)
echo.
goto cloudflare

:servidor
echo  Para desligar, feche esta janela.
echo.
:inicio
node server.js
if %errorlevel%==42 goto inicio
pause
goto :eof

:testngrok
rem Aceita so o ngrok versao 3
"%~1" version 2>nul | find " 3." >nul && set "NGX=%~1"
exit /b
