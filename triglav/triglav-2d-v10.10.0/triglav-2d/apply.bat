@echo off
chcp 65001 >nul
title TRIGLAV - auto-apply
cd /d "%~dp0"

echo.
echo ============================================================
echo   TRIGLAV  ·  auto-apply патчей
echo ============================================================
echo.
echo   Шаг 1 из 2.  Скопируй патч из чата  (Ctrl+A, Ctrl+C)
echo                Потом нажми Enter здесь.
echo.
echo ============================================================
echo.

pause >nul

set PY_CMD=

where python >nul 2>nul
if %errorlevel%==0 set PY_CMD=python
if "%PY_CMD%"=="" (
    where py >nul 2>nul
    if %errorlevel%==0 set PY_CMD=py -3
)
if "%PY_CMD%"=="" (
    where python3 >nul 2>nul
    if %errorlevel%==0 set PY_CMD=python3
)

if "%PY_CMD%"=="" (
    echo.
    echo   ОШИБКА: не найден Python.
    echo.
    echo   Установи Python 3: https://www.python.org/downloads/
    echo   При установке отметь "Add Python to PATH".
    echo.
    pause
    exit /b 1
)

%PY_CMD% apply.py

echo.
echo ============================================================
echo   Шаг 2 из 2.  Прочитал результат? Нажми Enter, чтобы
echo                закрыть окно.
echo ============================================================
echo.

pause >nul