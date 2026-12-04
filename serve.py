"""Run a local server:  python serve.py   ->  http://localhost:8000"""
import http.server
import os
import socketserver
import webbrowser
from pathlib import Path

PORT = 8000
os.chdir(Path(__file__).parent)

with socketserver.TCPServer(("", PORT), http.server.SimpleHTTPRequestHandler) as s:
    print(f"A Little Christmas Magic -> http://localhost:{PORT}  (Ctrl+C to stop)")
    webbrowser.open(f"http://localhost:{PORT}")
    s.serve_forever()
