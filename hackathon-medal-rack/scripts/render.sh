#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p output/previews
model=models/hackathon-medal-rack.sc

# SolidCraft uses Z-up views. The rack's wall-mount plane is XY with Z front,
# so its front elevation is SolidCraft's Top view; right is rotated 90° CCW,
# and the wall side (rear) is the Bottom view rotated 180°.
solidcraft-cli snapshot "$model" --out output/previews/front.png \
  --view top --width 1400 --height 1200 --no-grid --no-axes --quality fine
solidcraft-cli snapshot "$model" --out output/previews/isometric.png \
  --view iso --width 1400 --height 1200 --no-grid --no-axes --quality fine
solidcraft-cli snapshot "$model" --out output/previews/side_raw.png \
  --view right --width 1400 --height 1200 --no-grid --no-axes --quality fine
solidcraft-cli snapshot "$model" --out output/previews/rear_raw.png \
  --view bottom --width 1400 --height 1200 --no-grid --no-axes --quality fine
python3 - <<'PY'
from PIL import Image
Image.open("output/previews/side_raw.png").rotate(90, expand=True).save("output/previews/side.png")
Image.open("output/previews/rear_raw.png").rotate(180, expand=True).save("output/previews/rear.png")
PY
rm -f output/previews/side_raw.png output/previews/rear_raw.png output/previews/*_test.png
echo "previews written to output/previews"
