#!/usr/bin/env python3
"""Control local alerts, effects or stream goals without exposing its control token."""
import argparse
import ipaddress
import json
import os
from pathlib import Path
import urllib.error
import urllib.parse
import urllib.request

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('action', choices=['alert', 'ttfx', 'goals'])
parser.add_argument('payload', help='JSON request object')
parser.add_argument('--url', default='http://127.0.0.1:8787')
args = parser.parse_args()
url = urllib.parse.urlsplit(args.url)
local = url.hostname == 'localhost'
try:
    local = local or ipaddress.ip_address(url.hostname).is_loopback
except ValueError:
    pass
if url.scheme != 'http' or not local or url.username or url.password:
    parser.error('--url must be an HTTP loopback URL')
root = Path(__file__).resolve().parents[1]
try:
    payload = json.loads(args.payload)
    if not isinstance(payload, dict):
        parser.error('payload must be a JSON object')
    token = os.environ.get('OVERLAY_CONTROL_TOKEN') or (root / '.overlay-control-token.local').read_text().strip()
    request = urllib.request.Request(args.url.rstrip('/') + '/api/' + args.action,
        data=json.dumps(payload).encode(), headers={'Content-Type':'application/json','Authorization':'Bearer ' + token})
    with urllib.request.urlopen(request, timeout=10) as response:
        print(response.read().decode())
except (OSError, ValueError) as error:
    if isinstance(error, urllib.error.HTTPError):
        parser.exit(1, 'Overlay rejected the request: HTTP ' + str(error.code) + '\n')
    parser.exit(1, 'Cannot submit local request. Check the running server, JSON, and private token file.\n')
