#!/bin/sh
# Draws the PNG icons and the share preview in public/ from the SVGs in brand/. Needs rsvg-convert (librsvg).
set -e
cd "$(dirname "$0")/.."
rsvg-convert -w 180 -h 180 brand/icon-square.svg -o public/apple-touch-icon.png
rsvg-convert -w 192 -h 192 brand/logo.svg -o public/icon-192.png
rsvg-convert -w 512 -h 512 brand/logo.svg -o public/icon-512.png
rsvg-convert -w 512 -h 512 brand/icon-maskable.svg -o public/icon-maskable-512.png
rsvg-convert -w 1200 -h 630 brand/share.svg -o public/share.png
