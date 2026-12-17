# Printability report (summary)

Machine-readable report: `output/reports/printability_report.json`.

- Assumed bed: 256 × 256 mm; 2 mm margin used by validation.
- Full assembly: 320 × 290 × 30 mm — does **not** fit the assumed bed.
- Modular set: all 15 bodies fit with margin; largest width is `HeaderText`
  at 251.25 mm, largest height is `Decor_Right` at 196.8 mm.
- All individual STL meshes are watertight (0 non-manifold edges).
- Frame quadrants require supports under hook shelves/lips when printed rear
  face down. Overhang heuristic is reported in the JSON report.
- Thin decorative islands (0.8–1.2 mm high) print best flat on the rear face
  with a brim or enclosed chamber.
- Hooks are integrated in the frame quadrants in this revision; for maximum
  load capacity, print the `hook-test-coupon` first and consider adding
  replaceable hooks in a future revision.

Suggested slicer start: PETG, 0.4 mm nozzle, 0.2 mm layer height, 4–6 wall
loops, 30–40% gyroid infill, tree supports under frame hooks. These are
starting values only and are not load-certified.
