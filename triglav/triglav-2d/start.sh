#!/usr/bin/env bash
cd "$(dirname "$0")"
PORT=8000
echo; echo " Local URLs:"
(hostname -I 2>/dev/null || ipconfig getifaddr en0 2>/dev/null) | awk -v p=$PORT '{for(i=1;i<=NF;i++) print "   http://" $i ":" p}'
echo
if command -v python3 >/dev/null 2>&1; then python3 -m http.server "$PORT" --bind 0.0.0.0 & SRV=$!
elif command -v python >/dev/null 2>&1; then python -m http.server "$PORT" --bind 0.0.0.0 & SRV=$!
elif command -v node >/dev/null 2>&1; then npx http-server -p "$PORT" -a 0.0.0.0 & SRV=$!
else echo "Need python3 or node"; exit 1; fi
sleep 1
if command -v xdg-open >/dev/null 2>&1; then xdg-open "http://localhost:$PORT"
elif command -v open >/dev/null 2>&1; then open "http://localhost:$PORT"; fi
wait $SRV