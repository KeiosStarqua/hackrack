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
solidcraft-cli run --in models/hackathon-medal-rack-modular.sc commands/export_quadrants.json --quiet
solidcraft-cli run --in models/hackathon-medal-rack.sc commands/export_full_parts.json --quiet

solidcraft-cli run commands/hook_coupon.json \
  --save models/hook-test-coupon.sc \
  --out output/stl/hook-test-coupon.stl \
  --out output/step/hook-test-coupon.step \
  --json-out output/reports/coupon_build_results.json --results --param-check strict
solidcraft-cli eval models/hook-test-coupon.sc --json-out output/reports/coupon_measure.json
solidcraft-cli eval output/step/hackathon-medal-rack.step --json-out output/reports/step_measure.json
cp models/hackathon-medal-rack.sc ../hackrack.sc
for ext in stl step 3mf; do
  cp "output/$ext/hackathon-medal-rack.$ext" "../hackrack.$ext"
done
echo "SolidCraft build complete: $root/models"
