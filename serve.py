#!/usr/bin/env python3
"""Serve Krampus at /, Pip & Pom at /pip-and-pom/ and the guide at /guide/, on this computer
and its Tailscale address.

Needs only Python 3. Nothing outside those three folders is served.
"""
import argparse
import http.server
import json
import subprocess
import threading
from functools import partial
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map, '.js': 'text/javascript', '.woff2': 'font/woff2'}
    protocol_version = 'HTTP/1.1'

    def translate_path(self, path):
        clean = path.split('?', 1)[0].split('#', 1)[0]
        folder, rest = 'game', clean
        for name in ('guide', 'pip-and-pom', 'game'):      # /game/ too: Pip & Pom borrows files from it
            if clean == f'/{name}' or clean.startswith(f'/{name}/'):
                folder, rest = name, clean[len(name) + 1:] or '/'
        self.directory = str(ROOT / folder)
        return super().translate_path(rest)

    def do_GET(self):
        if self.path in ('/guide', '/pip-and-pom'):
            self.send_response(301)
            self.send_header('Location', self.path + '/')
            self.send_header('Content-Length', '0')
            self.end_headers()
            return
        super().do_GET()

    def list_directory(self, path):
        self.send_error(404)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')  # always pick up edits
        super().end_headers()

    def log_message(self, *args):
        pass


def tailscale():
    """Return (ip, name) of this machine on the tailnet, or (None, None)."""
    try:
        out = subprocess.run(['tailscale', 'status', '--json'], capture_output=True, text=True, timeout=5, check=True).stdout
        me = json.loads(out)['Self']
        ip = next(a for a in me['TailscaleIPs'] if '.' in a)
        return ip, me.get('DNSName', '').rstrip('.')
    except (OSError, subprocess.SubprocessError, KeyError, StopIteration, ValueError, TypeError):
        return None, None


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--port', type=int, default=8123)
    ap.add_argument('--lan', action='store_true', help='listen on every network, not just Tailscale and this computer')
    ap.add_argument('--local', action='store_true', help='listen on this computer only')
    args = ap.parse_args()
    ip, name = (None, None) if args.local else tailscale()
    hosts = ['0.0.0.0'] if args.lan else ['127.0.0.1'] + ([ip] if ip else [])
    servers = []
    for host in hosts:
        try:
            servers.append(http.server.ThreadingHTTPServer((host, args.port), partial(Handler, directory=str(ROOT / 'game'))))
        except OSError as e:
            raise SystemExit(f'Cannot listen on {host}:{args.port} ({e.strerror}). Is it already running? Try --port 8124')
    print("\n  The Christmas games are running\n")
    print(f'  This computer:  http://localhost:{args.port}/')
    if ip:
        print(f'  iPad over VPN:  http://{name or ip}:{args.port}/')
        if name:
            print(f'             or:  http://{ip}:{args.port}/')
    elif not args.local:
        print('  Tailscale was not found, so the iPad cannot connect. Start it, or use --lan.')
    print('\n  That is Krampus. Add pip-and-pom/ to the address for the two-player game, or guide/ for the guides.\n  Stop with Ctrl+C\n', flush=True)
    for s in servers[1:]:
        threading.Thread(target=s.serve_forever, daemon=True).start()
    try:
        servers[0].serve_forever()
    except KeyboardInterrupt:
        print('\n  Bye!')


if __name__ == '__main__':
    main()
