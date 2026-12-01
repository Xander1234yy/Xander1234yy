#!/usr/bin/env bash
# Installeert de hooks, bouwt de app, zet hem in ~/Applications en start hem.
set -euo pipefail
cd "$(dirname "$0")"
python3 scripts/ctb.py install
./build.sh
mkdir -p "$HOME/Applications"
rm -rf "$HOME/Applications/ClaudeTouchBar.app"
cp -R build/ClaudeTouchBar.app "$HOME/Applications/"
open "$HOME/Applications/ClaudeTouchBar.app"
echo "Klaar. Geef 'Claude Touch Bar' toegang in Systeeminstellingen → Privacy en beveiliging → Toegankelijkheid."
