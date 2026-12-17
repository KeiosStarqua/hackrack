#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
root=$(pwd)
mkdir -p models commands output/{step,stl,3mf,previews,reports} output/stl/parts/full

bun src/generate.ts

solidcraft-cli run commands/assembly.json \
  --save models/hackathon-medal-rack.sc \
  --out output/step/hackathon-medal-rack.step \
  --out output/stl/hackathon-medal-rack.stl \
  --out output/3mf/hackathon-medal-rack.3mf \
  --json-out output/reports/build_results.json --results --param-check strict

solidcraft-cli run commands/modular.json \
  --save models/hackathon-medal-rack-modular.sc \
  --out output/step/hackathon-medal-rack-modular.step \
  --out output/3mf/hackathon-medal-rack-modular.3mf \
  --json-out output/reports/modular_build_results.json --results --param-check strict

solidcraft-cli eval models/hackathon-medal-rack.sc --json-out output/reports/measure.json
solidcraft-cli eval models/hackathon-medal-rack-modular.sc --json-out output/reports/modular_measure.json

solidcraft-cli run --in models/hackathon-medal-rack-modular.sc commands/export_modular_parts.json --quiet
solidcraft-cli run --in models/hackathon-medal-rack.sc commands/export_full_parts.json --quiet

# Optional: build a standalone hook + joint test coupon for physical fit checks.
if [ -f commands/hook_coupon.json ]; then
  solidcraft-cli run commands/hook_coupon.json \
    --save models/hook-test-coupon.sc \
    --out output/stl/hook-test-coupon.stl \
    --out output/step/hook-test-coupon.step \
    --json-out output/reports/coupon_build_results.json --results --param-check strict
fi
echo "SolidCraft build complete: $root/models"
