# HackRack V2

![Studio view rendered from the SolidCraft 3MF](output/previews/studio.png)

HackRack is a 320 × 290 × 30 mm wall-mounted medal rack. The reference is
[the original design image](../hackathon-rack.jpg). The structural frame and all
21 hooks form one continuous solid. Graphite and blue features are separate
selectable bodies in the [SolidCraft assembly](models/hackathon-medal-rack.sc).

| Body | Geometry |
|---|---|
| Frame | 8 mm web, 12 mm faceted rails, rounded windows, open bottom and raised side guards |
| DisplayPanel | 242 × 65 × 4 mm insert, R5 corners, 0.25 mm fit allowance, 3 mm backing |
| HeaderText | Nine custom angular capitals, 27 mm cap height, 3.2 mm relief and 0.64 mm front bevel |
| Decor | 45° PCB runs in 0.7 mm channels, circular pads, two seated rings, faceted plates, three hexagonal shields and 42 curved side stripes |

The hooks sit on 36 mm centres with 52 mm row spacing. Each 11 mm wide
hook has a 6 mm section, R4 inner bend, R3 tip, a tapered 8 mm root and
22 mm projection beyond the web. Side faces stay planar for the blue strips.
The two Ø5.6 mm through holes sit 284 mm apart. Counterbores measure
Ø11 × 3.6 mm. Check the actual screw head against that recess.

## Build and edit

From this directory run the following with Bun, SolidCraft CLI and Python 3.
The camera snapshots also require Pillow.

```sh
./scripts/build.sh
./scripts/render.sh
./scripts/validate.sh
```

Edit [parameters.json](config/parameters.json) for dimensions, colours and
layout. Bun runs [generate.ts](src/generate.ts) to produce the cumulative
[SolidCraft commands](commands/). SolidCraft is the only geometry engine.
The build creates editable full, modular and test models under `models/`,
writes exports under `output/` and mirrors the active assembly to
`../hackrack.{sc,step,stl,3mf}`. Run `python3 ../web/scripts/sync-model.py`
to refresh the local viewer assets. Classic remains archived separately.
Generated model files, command scripts, reports, previews and web assets are
git-ignored and rebuilt by CI; only parameters, TypeScript, scripts and docs
are tracked.

## CI/CD

GitHub Actions rebuilds the model on every push; no generated binary needs to
be committed.

- Pull requests, push to `main` and manual dispatch: `.github/workflows/ci.yml`
  builds and validates CAD, then syncs the generated assets and runs the web
  tests, type check and build. The generated model is uploaded as the
  `hackrack-model` workflow artifact for inspection.
- Tags matching `v*`: `.github/workflows/release.yml` rebuilds the model and
  publishes a GitHub Release containing `hackrack.sc`, `hackrack.step`,
  `hackrack.stl`, `hackrack.3mf`, `hackrack-parts.zip`, `rack.json`,
  `validation-report.json` and `SHA256SUMS`.

The shared build lives in `.github/workflows/reusable-cad-build.yml`; it pins
SolidCraft CLI 0.66.0 from the upstream AppImage with its SHA-256 check. The
website reads the active model and its metadata from the latest GitHub Release
through its own `/api/release/...` proxy, so model releases do not require a
website redeploy. Deploying the website is manual (see `web/README.md`).

The hook count and spacing can also be edited live in the full design.
Regenerate from configuration after changing the envelope, row count,
panel, lettering, hook cross section or decoration. Some profile coordinates
and edge selections are computed in TypeScript. Keep the panel clear of the
header and check the seam plan when changing hook spacing. The custom
alphabet includes H, A, C, K, T, O and N.

[Front](output/previews/front.png) · [Isometric](output/previews/isometric.png) ·
[Side](output/previews/side.png) · [Rear](output/previews/rear.png).
The optional [studio render](scripts/studio.py) shades the original 3MF
triangles with illustrative graphite and metallic blue finishes. Its script
documents the command. The native model stores solid colours.

## Manufacture and verification

For a 256 mm bed use the four registered two-colour
[quadrant files](output/3mf/) and the separate panel, lettering and pins
under [parts](output/stl/parts/). The full 3MF and modular assembly retain
their assembled positions. See [assembly](docs/assembly_instructions.md),
[print setup](docs/printability.md) and [coupon tests](docs/prototype_testing.md).

The [validation report](output/reports/validation_report.json) covers
closed bodies, STEP reimport, STL edge pairing, 3MF colours, material
contacts, screw clearances, selected wall and hook sections, pin volume,
bed fit and parameter rebuilds. SolidCraft reports some acute mesh triangles
at corners and separate shells in the two blue compounds. The
[mesh report](output/reports/mesh_validation.json) records each STL's
edge counts and signed volume. The [section calculation](scripts/validate.py)
illustrates bending demand under an assumed force. It does not establish
a safe working load. Test the print, joints and wall attachment separately.
