#!/bin/bash
# Dubbelklik om de WhatsApp-lezer van de regiebank te starten.
cd "$(dirname "$0")"
exec python3 lezer.py "$@"
