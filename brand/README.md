# Brand files

The Will it fit? logo: a madras-wrapped parcel going into an open cardboard box.

All of it was drawn for this project, as SVG, in December 2026. Nothing here comes from a stock library or another work, so it is covered by the repo's licence.

| File | What it is |
|---|---|
| `mark.svg` | The mark alone. The masthead draws the same shapes inline (`src/ui/Logo.tsx`). |
| `logo.svg` | The mark on its blue tile. Source of `public/icon-192.png` and `icon-512.png`. |
| `icon-square.svg` | Full-bleed square for `public/apple-touch-icon.png`. |
| `icon-maskable.svg` | Full-bleed square with a safe margin, for `public/icon-maskable-512.png`. |
| `share.svg` | The 1200 × 630 share preview, `public/share.png`. Its type is Rubik drawn as outlines. |

`public/favicon.svg` is a simpler cut of the mark with fewer, bigger shapes, so it still reads at 16 pixels.

After changing an SVG here, run `scripts/make-icons.sh` (needs `rsvg-convert`) to redraw the PNGs.
