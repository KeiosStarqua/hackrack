# Physical prototype testing checklist

No load capacity is certified by the CAD/mesh checks. Perform physical tests:

1. **Fit coupon**: print `output/stl/hook-test-coupon.stl`. Verify the printed
   Ø3 pin enters the Ø3.5 hole with the intended 0.25 mm radial clearance and
   the hook accepts a typical medal ribbon width.
2. **Parameter coupon**: inspect the hook and frame seam for stringing,
   layer adhesion, and support removal marks.
3. **Modular seam test**: assemble the four frame quadrants with pins; verify
   flush alignment on the rear mounting plane (flat against a straight edge).
4. **Mounting test**: attach to a scrap wall board of similar material using
   the intended anchors; verify the counterbore accepts the chosen screw head
   and the rack sits flat without rocking.
5. **Static load test**: hang progressively heavier calibration weights on one
   hook at a time (start far below expected medal mass) and inspect the hook
   root/shelf for whitening, cracking, or creep. Record the first visible
   damage or permanent deformation; do not extrapolate a certified rating.
6. **Environmental/retention test**: with representative ribbons/medals, check
   that the upturned lip prevents forward slip and that ribbons on
   hooks 36 mm apart do not collide for the intended medal widths.
7. **Multi-color print test**: print one black frame quadrant together with its blue
   decor piece to confirm purge/color alignment and adhesion across the stepped
   front-face interface.

Report actual printer, filament brand, ambient conditions, slicer version,
and test results with each physical build.
