#!/usr/bin/env sh
cd -- "$(dirname -- "$0")" || exit 1
if command -v python3 >/dev/null 2>&1; then
    exec python3 server.py
elif command -v python >/dev/null 2>&1; then
    exec python server.py
else
    printf '%s\n' 'Python 3 is required to run this local game.'
    exit 1
fi
