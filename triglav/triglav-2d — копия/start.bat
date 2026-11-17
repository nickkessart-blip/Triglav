@echo off
setlocal

cd /d "%~dp0"

echo.
echo ==========================================
echo   TRIGLAV - Local Server
echo ==========================================
echo.

where python >nul 2>nul
if %errorlevel%==0 (
    echo Python найден.
    echo.
    echo Открываю:
    echo http://localhost:8000
    echo.
    start "" "http://localhost:8000"
    python -m http.server 8000 --bind 0.0.0.0
    goto :eof
)

where py >nul 2>nul
if %errorlevel%==0 (
    echo Python Launcher найден.
    echo.
    echo Открываю:
    echo http://localhost:8000
    echo.
    start "" "http://localhost:8000"
    py -3 -m http.server 8000 --bind 0.0.0.0
    goto :eof
)

where python3 >nul 2>nul
if %errorlevel%==0 (
    echo python3 найден.
    echo.
    echo Открываю:
    echo http://localhost:8000
    echo.
    start "" "http://localhost:8000"
    python3 -m http.server 8000 --bind 0.0.0.0
    goto :eof
)

where node >nul 2>nul
if %errorlevel%==0 (
    echo Node.js найден.
    echo.
    echo Открываю:
    echo http://localhost:8000
    echo.
    start "" "http://localhost:8000"
    npx --yes http-server -p 8000 -a 0.0.0.0
    goto :eof
)

echo.
echo ОШИБКА: не найден Python или Node.js.
echo.
echo Игра не будет запускаться через file://
echo.
echo Установи Python 3:
echo https://www.python.org/downloads/
echo.
pause