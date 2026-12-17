# HackRack

Run `bun install` and `bun run dev` from this directory. The TanStack Start app opens the first publication in `src/data/models.ts` on the full viewport. Each catalog entry has a stable `/models/$slug` route.

## Controls

Drag to orbit, right-drag to pan, and scroll or pinch to zoom. The cube selects a view. Its arrow opens the full view list. Press **F** to fit visible geometry, **P** to present, and **Escape** to leave presentation or dismiss a panel. The share menu can include the camera, projection, render mode, clipping plane and hidden parts.

## Refresh the publications

Run `python3 scripts/sync-model.py` with Python 3.10 or newer after exporting the models from SolidCraft (`hackathon-medal-rack/scripts/build.sh`). This generates `public/hackathon-medal-rack.*` and `src/data/rack.json` for local tests and CI verification; these are git-ignored. The active website page does not require them at build time: it loads `/api/release/manifest` and `/api/release/hackrack.*` from the latest GitHub Release (the server-side proxy avoids the browser CORS limit on GitHub release assets). A normal build does not require Python or the CAD application.

- The 320 mm assembly release manifest uses the source from `../hackathon-medal-rack/models/` and STL, STEP, 3MF, measurement and validation reports from its sibling `output/` directory. The sync script matches the ordered STL triangles to the 3MF objects within 0.0001 mm before saving body ranges, and records the short STL revision, version, build date and validation summary in `src/data/rack.json`. Export all files and the report from the same revision.
- The classic model is archived in `public/hackrack.sc`, `public/hackrack.stl`, `public/hackrack.step` with metadata in `src/data/hackrack.json`. Its single body is grouped by surface using the pocket, rail and hook parameters. Hiding a surface does not rebuild or close the mesh.
- Source parameter expressions come from each SC archive. Body metrics for the assembly come from the SolidCraft report. Interactive distances and bounds use the triangle mesh. The mesh edge check counts paired edges per body at 0.0001 mm resolution and does not test self-intersections or guarantee printability.

## Verification and deploy

Run `bun test`, `bunx tsc --noEmit` and `bun run build`. The publication tests cover file sizes, mesh bounds, triangle counts, body mapping, volume agreement and saved view links. Update expected dimensions when intentionally replacing a design.

CI (`.github/workflows/ci.yml`) runs the CAD build, sync and those web commands on PRs and pushes to `main`; tags `v*` publish a GitHub Release with the model files and `rack.json`. There is no automatic website deploy. Deploy manually after a release or web change from this directory with `bun run deploy` (`cf deploy`), or `just deploy` from the repository root. A release is what updates the model shown on the live site.
