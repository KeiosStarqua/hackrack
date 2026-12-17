# HackRack

Run `bun install` and `bun run dev` from this directory. The TanStack Start app opens the first publication in `src/data/models.ts` on the full viewport. Each catalog entry has a stable `/models/$slug` route.

## Controls

Drag to orbit, right-drag to pan, and scroll or pinch to zoom. The cube selects a view. Its arrow opens the full view list. Press **F** to fit visible geometry, **P** to present, and **Escape** to leave presentation or dismiss a panel. The share menu can include the camera, projection, render mode, clipping plane and hidden parts.

## Refresh the publications

Run `python3 scripts/sync-model.py` with Python 3.10 or newer after exporting the models from SolidCraft. The viewer runs from the checked-in files under `public/` and `src/data/`. A normal build does not require Python or the CAD application.

- The 320 mm assembly uses the source from `../hackathon-medal-rack/models/` and STL, STEP, 3MF and measurement report from its sibling `output/` directory. The script matches the ordered STL triangles to the 3MF objects within 0.0001 mm before saving body ranges. Export all files and the report from the same revision.
- The classic model uses `../hackrack.sc`, `../hackrack.stl` and `../hackrack.step`. Its single body is grouped by surface using the pocket, rail and hook parameters. Hiding a surface does not rebuild or close the mesh.
- Source parameter expressions come from each SC archive. Body metrics for the assembly come from the SolidCraft report. Interactive distances and bounds use the triangle mesh. The mesh edge check counts paired edges per body at 0.0001 mm resolution and does not test self-intersections or guarantee printability.

## Verification

Run `bun test`, `bunx tsc --noEmit` and `bun run build`. The publication tests cover file sizes, mesh bounds, triangle counts, body mapping, volume agreement and saved view links. Update expected dimensions when intentionally replacing a design.
