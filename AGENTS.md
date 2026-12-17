# hackrack

## CAD workflow — SolidCraft only

- Produce the 3D-printable Hackathon medal display rack with **SolidCraft** (MCP tools / CLI), not CadQuery, FreeCAD scripts, or another CAD kernel.
- Keep the model parametric in SolidCraft: parameters for width, height, thickness, rails, hook count/spacing and decoration.
- Save the editable design as `hackrack.sc`; export `hackrack.step` for CAD import and `hackrack.stl` for 3D printing.
- Reference target: about 320 × 290 mm, 3 horizontal rails × 7 J-hooks (21 hooks), raised "HACKATHON" lettering, recessed central display panel, 2 top mounting holes with screw-head recesses, cyberpunk/PCB accent details.
- Before finishing a geometry change, verify with `measure` (volume, bounding box, closed body) and save/export the actual files into this repo.

## SolidCraft-native project (`hackathon-medal-rack/`)

- Source of truth: TypeScript generator `src/generate.ts` → JSON command scripts `commands/*.json` → `solidcraft-cli`.
- Build: `cd hackathon-medal-rack && ./scripts/build.sh` (writes `models/*.sc`, STEP/STL/3MF, part STLs, reports).
- Render: `./scripts/render.sh`; validate: `./scripts/validate.sh`.
- Never use CadQuery/OpenSCAD/FreeCAD as the primary modeler; only SolidCraft geometry and native `.sc` timeline.
- Check `config/parameters.json` and `output/reports/validation_report.json` after changes; report unsupported or deferred features honestly.
