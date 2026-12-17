# HackRack

Run `bun install` and `bun run dev` from this directory. The TanStack Start app opens the first publication in `src/data/models.ts` on the full viewport. Each catalog entry has a stable `/models/$slug` route.

## Controls

Drag to orbit, right-drag to pan, and scroll or pinch to zoom. The cube selects a view. Its arrow opens the full view list. Press **F** to fit visible geometry, **P** to present, and **Escape** to leave presentation or dismiss a panel. The share menu can include the camera, projection, render mode, clipping plane and hidden parts.

## Refresh the publications

Run `python3 scripts/sync-model.py` with Python 3.10 or newer after exporting the models from SolidCraft (`hackathon-medal-rack/scripts/build.sh`). The viewer runs from generated files under `public/` and `src/data/rack.json`; these are git-ignored and recreated locally or by CI before build/test. A normal build does not require Python or the CAD application once those files exist.

- The 320 mm assembly uses the source from `../hackathon-medal-rack/models/` and STL, STEP, 3MF, measurement and validation reports from its sibling `output/` directory. The script matches the ordered STL triangles to the 3MF objects within 0.0001 mm before saving body ranges, and records the short STL revision, version, build date and validation summary in `src/data/rack.json`. Export all files and the report from the same revision.
- The classic model is archived in `public/hackrack.sc`, `public/hackrack.stl`, `public/hackrack.step` with metadata in `src/data/hackrack.json`. Its single body is grouped by surface using the pocket, rail and hook parameters. Hiding a surface does not rebuild or close the mesh.
- Source parameter expressions come from each SC archive. Body metrics for the assembly come from the SolidCraft report. Interactive distances and bounds use the triangle mesh. The mesh edge check counts paired edges per body at 0.0001 mm resolution and does not test self-intersections or guarantee printability.

## Verification

Run `bun test`, `bunx tsc --noEmit` and `bun run build`. The publication tests cover file sizes, mesh bounds, triangle counts, body mapping, volume agreement and saved view links. Update expected dimensions when intentionally replacing a design.

CI runs the same steps after downloading the CAD artifact (`.github/workflows/ci.yml`). Push to `main` deploys with `bun run deploy` (`cf deploy`) using the `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` repository secrets; tags `v*` publish the CAD release artifacts.
