#!/usr/bin/env bash
# Starts the game's web server. Options: ./play.sh --help
exec python3 "$(dirname "$(readlink -f "$0")")/serve.py" "$@"
