#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
case "$(uname -m)" in
  arm64) arch=arm64 ;;
  x86_64) arch=x64 ;;
  *) echo "Unsupported macOS architecture" >&2; exit 1 ;;
esac
rid="osx-$arch"
project=src/NoteeBox.Desktop/NoteeBox.Desktop.csproj
version=$(python3 -c 'from xml.etree import ElementTree as E; import sys; print(E.parse(sys.argv[1]).findtext("PropertyGroup/Version"))' "$project")
stage=$(mktemp -d "${TMPDIR:-/tmp}/NoteeBox.XXXXXXXX")
app="$stage/layout/NoteeBox.app"
bin="$app/Contents/MacOS"
assets="$app/Contents/Resources"
out="$PWD/artifacts/macos"
name="NoteeBox-macos-$arch"
mkdir -p "$bin" "$assets" "$out"
dotnet publish "$project" -c Release --self-contained true -r "$rid" -o "$bin" \
  -p:PublishSingleFile=true -p:EnableCompressionInSingleFile=true -p:DebugType=none -p:DebugSymbols=false
unset NOTEEBOX_EMBED_GOOGLE_DESKTOP_SECRET NOTEEBOX_GOOGLE_CLIENT_ID
test -s "$bin/libNoteeBoxMac.dylib"
test -x "$bin/NoteeBox"
cp LICENSE THIRD-PARTY-NOTICES.md "$assets/"
cp -R LICENSES "$assets/"
for notice in LICENSE THIRD-PARTY-NOTICES.md; do
  if [[ -f "$bin/$notice" ]]; then mv "$bin/$notice" "$assets/$notice"; fi
done

# Produce a native multi-resolution icon from the existing brand asset.
icon="$stage/NoteeBox.iconset"
mkdir -p "$icon"
for size in 16 32 128 256 512; do
  sips -z "$size" "$size" src/NoteeBox.Desktop/Assets/Brand/mark-light.png --out "$icon/icon_${size}x$size.png" >/dev/null
  sips -z "$((size*2))" "$((size*2))" src/NoteeBox.Desktop/Assets/Brand/mark-light.png --out "$icon/icon_${size}x$size@2x.png" >/dev/null
done
iconutil --convert icns --output "$assets/NoteeBox.icns" "$icon"
sed "s/@VERSION@/$version/g" macos/Info.plist > "$app/Contents/Info.plist"
plutil -lint "$app/Contents/Info.plist"

# The preview is ad hoc signed. This is not a Developer ID signature or notarization.
for lib in "$bin"/*.dylib; do codesign --force --sign - --timestamp=none "$lib"; done
codesign --force --sign - --timestamp=none "$app"
codesign --verify --deep --strict --verbose=2 "$app"
file "$bin/NoteeBox" "$bin/libNoteeBoxMac.dylib"
lipo "$bin/NoteeBox" -verify_arch "$(uname -m)"
lipo "$bin/libNoteeBoxMac.dylib" -verify_arch "$(uname -m)"

xcrun clang -fobjc-arc -framework AppKit -framework CoreGraphics macos/FullscreenProbe.m -o "$stage/probe"
smoke=0
for language in ru en; do
  python3 macos/check_app.py "$bin/NoteeBox" "$language" "$stage/probe" || smoke=1
done
codesign --verify --deep --strict "$app"
# Launch Services associates login items with installed bundles, not the staging directory.
if [[ "$GITHUB_ACTIONS" == "true" ]]; then
  installed="$HOME/Applications/NoteeBox.app"
  test ! -e "$installed"
  mkdir -p "$HOME/Applications"
  ditto "$app" "$installed"
  open -n -W --stdout "$stage/login.log" --stderr "$stage/login.err" --env GITHUB_ACTIONS=true \
    "$installed" --args --language=en --mac-smoke-test --probe-login
  cat "$stage/login.log" "$stage/login.err"
  grep -q 'OK Unregister login item' "$stage/login.log"
fi
test "$smoke" -eq 0
ln -s /Applications "$stage/layout/Applications"
hdiutil create -quiet -ov -format UDZO -fs HFS+ -volname NoteeBox -srcfolder "$stage/layout" "$out/$name.dmg"
hdiutil verify "$out/$name.dmg"
ditto -c -k --keepParent "$app" "$out/$name.zip"
(cd "$out" && shasum -a 256 "$name.dmg" "$name.zip" > "$name.sha256")
echo "Built $name for $version"
