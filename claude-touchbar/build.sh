#!/usr/bin/env bash
# Bouwt ClaudeTouchBar.app met alleen de Xcode Command Line Tools (geen Xcode-project nodig).
set -euo pipefail
cd "$(dirname "$0")"

APP="build/ClaudeTouchBar.app"
rm -rf "$APP"
mkdir -p "$APP/Contents/MacOS" "$APP/Contents/Resources"

swiftc -O \
  -import-objc-header app/Bridge.h \
  -F /System/Library/PrivateFrameworks -framework DFRFoundation \
  -framework AppKit -framework ApplicationServices \
  app/main.swift -o "$APP/Contents/MacOS/ClaudeTouchBar"

cp scripts/ctb.py "$APP/Contents/Resources/ctb.py"
cat > "$APP/Contents/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>CFBundleName</key><string>Claude Touch Bar</string>
  <key>CFBundleIdentifier</key><string>com.claudetouchbar.app</string>
  <key>CFBundleExecutable</key><string>ClaudeTouchBar</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0.0</string>
  <key>LSMinimumSystemVersion</key><string>10.15</string>
  <key>LSUIElement</key><true/>
</dict></plist>
PLIST

# Ad-hoc ondertekenen, zodat de Toegankelijkheid-toestemming blijft hangen.
codesign --force --sign - "$APP" >/dev/null
echo "Gebouwd: $APP"
