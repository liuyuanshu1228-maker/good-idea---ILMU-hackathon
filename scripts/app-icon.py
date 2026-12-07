# Generates the Lettuce Eat app icon: the 🥬 leafy-green emoji (as in the app header) on the cream background.
# Emoji art: Twemoji 1f96c by Twitter, Inc. and other contributors, CC-BY 4.0
# (https://github.com/jdecked/twemoji, https://creativecommons.org/licenses/by/4.0/). Not modified apart from placement.
# Run from the repo root: pip install cairosvg && python3 scripts/app-icon.py
import re, cairosvg
from pathlib import Path

root = Path(__file__).resolve().parent.parent
leaf = (root / "scripts/assets/twemoji-1f96c.svg").read_text()
paths = re.search(r"<svg[^>]*>(.*)</svg>", leaf, re.S).group(1)  # 36x36 viewBox

def svg(scale):
    # scale = leaf width as a share of the 512 icon; maskable icons need the art inside the middle 80% circle.
    size = 512 * scale
    off = (512 - size) / 2
    k = size / 36
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <!-- Leaf: Twemoji 1f96c, CC-BY 4.0, Twitter, Inc. and other contributors -->
  <defs>
    <radialGradient id="bg" gradientUnits="userSpaceOnUse" cx="256" cy="205" r="384">
      <stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#f6e7cc"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <g transform="translate({off:.1f} {off:.1f}) scale({k:.4f})">{paths}</g>
</svg>'''

icon, mask = svg(0.66), svg(0.5)
(root / "app/icon.svg").write_text(icon)
icons = root / "public/icons"
(icons / "icon.svg").write_text(icon)
(icons / "icon-maskable.svg").write_text(mask)
for out, src, px in [
    ("app/apple-icon.png", icon, 180),
    ("public/icons/icon-192.png", icon, 192),
    ("public/icons/icon-512.png", icon, 512),
    ("public/icons/icon-maskable-512.png", mask, 512),
]:
    cairosvg.svg2png(bytestring=src.encode(), write_to=str(root / out), output_width=px, output_height=px)
for px in (16, 32, 48):
    cairosvg.svg2png(bytestring=icon.encode(), write_to=f"/tmp/fav{px}.png", output_width=px, output_height=px)
print("done; build favicon with: convert /tmp/fav16.png /tmp/fav32.png /tmp/fav48.png app/favicon.ico")
