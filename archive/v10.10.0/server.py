"""Start Triglav without installing Python packages or using the internet."""
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from threading import Timer
import webbrowser

ROOT=Path(__file__).resolve().parent

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        # Avoid an old cached script being combined with a newly unpacked release.
        self.send_header('Cache-Control','no-cache')
        super().end_headers()

if __name__=='__main__':
    address='http://localhost:8000'
    try:
        server=ThreadingHTTPServer(('127.0.0.1',8000),partial(Handler,directory=str(ROOT)))
    except OSError:
        print('Port 8000 is busy. Close the previous Triglav server and try again.')
        input('Press Enter to close...')
        raise SystemExit(1)
    print('TRIGLAV v10.10.0')
    print(address)
    print('Keep this window open while playing. Ctrl+C stops the server.')
    Timer(.6,lambda:webbrowser.open(address)).start()
    try:server.serve_forever()
    except KeyboardInterrupt:pass
    finally:server.server_close()
